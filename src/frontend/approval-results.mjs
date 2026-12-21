const ACTIVE_LEASE_STATUSES = new Set([
  "reserved",
  "creating",
  "created",
  "assigning",
  "assigned",
  "linking",
  "recovering",
  "reconciling"
]);

export const REDACTED_APPROVAL_LABEL = "Existing approval";
export const REDACTED_APPROVAL_MESSAGE =
  "The approval status and Jira details are unavailable in the current Jira user context.";

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function hasActiveLease(operation, nowMs) {
  const leaseExpiresAt = Number(operation?.leaseExpiresAt);
  return Number.isFinite(leaseExpiresAt) &&
    leaseExpiresAt > nowMs &&
    ACTIVE_LEASE_STATUSES.has(operation?.status);
}

function linkFailuresFor(item) {
  const explicitFailures = asArray(item?.failedCustomerIssueLinks);
  if (explicitFailures.length) return explicitFailures;
  return asArray(item?.links?.results).filter((result) => result?.success !== true);
}

function isRedactedReplay(item) {
  const hasIssueKey = typeof item?.issueKey === "string" && item.issueKey.trim().length > 0;
  return item?.redacted === true || (item?.alreadyProcessed === true && !hasIssueKey);
}

function sanitizeRedactedReplay(item) {
  return {
    clusterId: item?.clusterId,
    redacted: true
  };
}

function deriveReconciliationRequired(createdResults, pending, failures) {
  const byCluster = new Map();
  const add = (entry) => {
    if (!entry?.clusterId) return;
    const existing = byCluster.get(entry.clusterId) ?? {};
    byCluster.set(entry.clusterId, { ...existing, ...entry });
  };

  for (const item of createdResults) {
    if (item.creation?.status === "needs_reconciliation") {
      add({
        clusterId: item.clusterId,
        status: item.status,
        issueKey: item.issueKey,
        code: item.creation.code,
        message: item.creation.message,
        outcomeUnknown: item.creation.outcomeUnknown === true,
        reconciliationRequired: item.creation.reconciliationRequired === true
      });
    }
  }

  for (const item of pending) {
    const creation = item?.creation;
    const needsReconciliation = item?.status === "needs_reconciliation" ||
      creation?.status === "needs_reconciliation" ||
      creation?.outcomeUnknown === true ||
      creation?.reconciliationRequired === true;
    if (needsReconciliation) {
      add({
        clusterId: item.clusterId,
        status: item.status,
        issueKey: item.issueKey,
        leaseExpiresAt: item.leaseExpiresAt,
        code: creation?.code,
        message: creation?.message ?? item.note,
        note: item.note,
        outcomeUnknown: creation?.outcomeUnknown === true ||
          (!creation && item.status === "needs_reconciliation"),
        reconciliationRequired: creation?.reconciliationRequired === true
      });
    }
  }

  for (const failure of failures) {
    if (failure?.stage === "reconcile") {
      // The pending creation record is authoritative. The reconcile stage
      // alone cannot distinguish an unknown outcome from a duplicate marker.
      const persisted = byCluster.get(failure.clusterId) ?? {};
      add({
        clusterId: failure.clusterId,
        stage: failure.stage,
        // Creation state is authoritative; the stage failure only fills gaps.
        code: persisted.code ?? failure.code,
        message: persisted.message ?? failure.message
      });
    }
  }

  return [...byCluster.values()];
}

/**
 * Map the Account 1 approveRecommendations response into conservative UI
 * state. Incomplete issue operations can appear in both created and pending;
 * those entries describe one operation, not two.
 */
export function deriveApprovalResultView(response, nowMs = Date.now()) {
  const createdEntries = asArray(response?.created);
  const pendingEntries = asArray(response?.pending);
  // Determine redaction at the cluster level from the raw response first.
  // Account 2 may return the minimal redacted acknowledgement in either
  // created[] or pending[]; every entry for that cluster is therefore redacted.
  const redactedClusterIds = new Set(
    [...createdEntries, ...pendingEntries]
      .filter((item) => item && typeof item === "object" && isRedactedReplay(item))
      .map((item) => item.clusterId)
      .filter(Boolean)
  );
  const emittedRedactedClusterIds = new Set();
  let malformedCreatedResults = 0;
  const createdResults = createdEntries.flatMap((item) => {
    if (!item || typeof item !== "object") {
      malformedCreatedResults += 1;
      return [];
    }

    if (redactedClusterIds.has(item.clusterId)) {
      // A cluster gets one generic acknowledgement. Do not allow a second
      // ordinary created[] entry to reintroduce hidden Jira details.
      if (emittedRedactedClusterIds.has(item.clusterId)) return [];
      emittedRedactedClusterIds.add(item.clusterId);
      return [sanitizeRedactedReplay(item)];
    }

    if (isRedactedReplay(item)) return [sanitizeRedactedReplay(item)];
    if (typeof item.issueKey === "string" && item.issueKey.trim()) return [item];

    malformedCreatedResults += 1;
    return [];
  });
  // Normalize a redacted pending acknowledgement into the same single,
  // generic already-processed view used for a redacted created[] entry.
  for (const item of pendingEntries) {
    if (!item || typeof item !== "object" ||
        !redactedClusterIds.has(item.clusterId) ||
        !isRedactedReplay(item) ||
        emittedRedactedClusterIds.has(item.clusterId)) {
      continue;
    }
    emittedRedactedClusterIds.add(item.clusterId);
    createdResults.push(sanitizeRedactedReplay(item));
  }
  // A redacted replay is a cluster-level acknowledgement only. Do not allow
  // other response arrays for the same cluster to reintroduce hidden details.
  const failures = asArray(response?.failures).filter(
    (failure) => !redactedClusterIds.has(failure?.clusterId)
  );
  const pending = pendingEntries.filter(
    (entry) => !redactedClusterIds.has(entry?.clusterId)
  );
  const conflicts = asArray(response?.conflicts).filter(
    (conflict) => !redactedClusterIds.has(conflict?.clusterId)
  );
  const reconciliationRequired = deriveReconciliationRequired(createdResults, pending, failures);

  const operations = createdResults.map((item) => {
    const redacted = item.redacted === true;
    const pendingEntry = redacted
      ? null
      : pending.find((entry) => entry?.clusterId === item.clusterId) ?? null;
    const active = !redacted && hasActiveLease(pendingEntry, nowMs);
    const alreadyProcessed = !redacted && item.alreadyProcessed === true;
    const completed = !redacted && item.status === "completed";
    const state = redacted
      ? "existing_approval"
      : active
        ? "processing"
        : alreadyProcessed
          ? "already_processed"
          : completed
            ? "completed"
            : item.creation?.status === "needs_reconciliation"
              ? "reconciliation_required"
              : "incomplete";
    const creation = item.creation?.status === "succeeded"
      ? (item.creation.reused === true ? "reused" : "created")
      : item.creation?.status === "needs_reconciliation"
        ? "reconciliation_required"
        : "unknown";

    return {
      item,
      pending: pendingEntry,
      active,
      alreadyProcessed,
      completed,
      state,
      creation,
      redacted,
      failures: redacted ? [] : failures.filter((failure) => failure?.clusterId === item.clusterId),
      linkFailures: redacted ? [] : linkFailuresFor(item)
    };
  });

  const pendingWithoutIssue = pending.filter((entry) =>
    !createdResults.some((item) => item.clusterId === entry?.clusterId)
  );
  const activePending = pending.filter((entry) => hasActiveLease(entry, nowMs));
  const createFailures = failures.filter((failure) => failure?.stage === "create");
  const retryableCreatePending = pending.filter((entry) => {
    const clusterFailures = failures.filter((failure) => failure?.clusterId === entry?.clusterId);
    const hasCreateFailure = clusterFailures.some((failure) => failure?.stage === "create");
    const hasDuplicateMarker = clusterFailures.some((failure) => failure?.code === "jira_duplicate_marker");
    const creation = entry?.creation;
    const knownFailure = creation?.status === "failed" &&
      creation.outcomeUnknown === false &&
      creation.reconciliationRequired === false &&
      creation.code !== "jira_duplicate_marker" &&
      !hasDuplicateMarker &&
      entry.status !== "needs_reconciliation";
    return hasCreateFailure && knownFailure;
  });
  const retryableCreateClusterIds = new Set(retryableCreatePending.map((entry) => entry.clusterId));
  const hasUnconfirmedCreateFailure = createFailures.some((failure) =>
    !retryableCreateClusterIds.has(failure.clusterId)
  );
  const hasRecoveryFailure = failures.some((failure) => failure?.stage === "recovery");
  const hasRetryableExistingIssue = operations.some((operation) =>
    operation.state === "incomplete" && !operation.active
  );
  const hasRetryableOperation = hasRetryableExistingIssue || retryableCreatePending.length > 0;

  return {
    operations,
    failures,
    pending,
    conflicts,
    reconciliationRequired,
    pendingWithoutIssue,
    activePending,
    retryableCreatePending,
    malformedCreatedResults,
    hasRetryableOperation,
    canRetry: hasRetryableOperation &&
      activePending.length === 0 &&
      conflicts.length === 0 &&
      reconciliationRequired.length === 0 &&
      !hasUnconfirmedCreateFailure &&
      !hasRecoveryFailure
  };
}


const INTENT_FIELD_LABELS = Object.freeze({
  assigneeAccountId: "Owner",
  summary: "Summary",
  issueTypeId: "Issue type ID",
  linkTypeName: "Link type",
  projectKey: "Engineering project",
  targetProjectKey: "Engineering project",
  customerIssueKeys: "Customer issues"
});

/**
 * Preserve Account 1's structured changedFields records so the UI renders the
 * server-supplied saved/submitted values instead of reconstructing them.
 */
export function getIntentConflictFields(conflict) {
  const changedFields = Array.isArray(conflict?.changedFields)
    ? conflict.changedFields
    : ["assigneeAccountId", "summary"];
  const seen = new Set();
  return changedFields
    .map((change) => typeof change === "string" ? { field: change } : change)
    .filter((change) =>
      change &&
      typeof change.field === "string" &&
      Object.prototype.hasOwnProperty.call(INTENT_FIELD_LABELS, change.field) &&
      !seen.has(change.field)
    )
    .map((change) => {
      const field = change.field;
      seen.add(field);
      return {
        key: field,
        label: INTENT_FIELD_LABELS[field],
        existingValue: Object.prototype.hasOwnProperty.call(change, "savedValue")
          ? change.savedValue
          : conflict?.existingIntent?.[field] ?? null,
        submittedValue: Object.prototype.hasOwnProperty.call(change, "submittedValue")
          ? change.submittedValue
          : conflict?.submittedIntent?.[field] ?? null
      };
    });
}

export function creationBadgeAppearance(creation) {
  if (creation === "created" || creation === "reused") return "success";
  if (creation === "reconciliation_required") return "warning";
  return "neutral";
}
export function getReconciliationPresentation(operation) {
  if (operation?.code === "jira_duplicate_marker") {
    return {
      title: "Duplicate marker requires manual inspection",
      guidance: "Multiple Jira issues were found with the same idempotency marker. Inspect the matching issues manually and determine which issue represents this operation. Do not create another issue."
    };
  }
  if (operation?.code === "jira_marker_not_visible") {
    return {
      title: "Marker search is inconclusive",
      guidance: "The marker search returned no visible match. Jira search visibility can lag behind creation, so an empty result is inconclusive and does not prove that the issue was not created. Do not create another issue."
    };
  }
  return {
    title: "Create outcome requires reconciliation",
    guidance: "The original create outcome cannot be confirmed. Reconcile the saved operation and Jira state before taking further action. Do not create another issue."
  };
}

