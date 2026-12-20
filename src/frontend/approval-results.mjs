const ACTIVE_LEASE_STATUSES = new Set([
  "reserved",
  "creating",
  "created",
  "assigning",
  "assigned",
  "linking",
  "recovering"
]);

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

/**
 * Convert Account 1's approveRecommendations response into conservative UI
 * state. A non-completed operation can appear in both created and pending;
 * those entries describe one operation, not two.
 */
export function deriveApprovalResultView(response, nowMs = Date.now()) {
  const createdEntries = asArray(response?.created);
  const createdResults = createdEntries.filter(
    (item) => item && typeof item.issueKey === "string" && item.issueKey.trim()
  );
  const failures = asArray(response?.failures);
  const pending = asArray(response?.pending);
  const operations = createdResults.map((item) => {
    const pendingEntry = pending.find((entry) => entry?.clusterId === item.clusterId) ?? null;
    const active = hasActiveLease(pendingEntry, nowMs);
    const alreadyProcessed = item.alreadyProcessed === true;
    const completed = item.status === "completed";
    const state = active
      ? "processing"
      : alreadyProcessed
        ? "already_processed"
        : completed
          ? "completed"
          : "incomplete";
    const creation = item.creation?.status === "succeeded"
      ? (item.creation.reused === true ? "reused" : "created")
      : "unknown";

    return {
      item,
      pending: pendingEntry,
      active,
      alreadyProcessed,
      completed,
      state,
      creation,
      failures: failures.filter((failure) => failure?.clusterId === item.clusterId),
      linkFailures: linkFailuresFor(item)
    };
  });

  const pendingWithoutIssue = pending.filter((entry) =>
    !createdResults.some((item) => item.clusterId === entry?.clusterId)
  );
  const activePending = pending.filter((entry) => hasActiveLease(entry, nowMs));

  // Retrying without a confirmed issue key can repeat an ambiguous create.
  // Recovery-stage failures are also withheld from the ordinary retry action.
  const hasUnconfirmedCreateFailure = failures.some((failure) =>
    failure?.stage === "create" &&
    !createdResults.some((item) => item.clusterId === failure.clusterId)
  );
  const hasRecoveryFailure = failures.some((failure) => failure?.stage === "recovery");
  const hasRetryableOperation = operations.some((operation) =>
    operation.state === "incomplete" && !operation.active
  );

  return {
    operations,
    failures,
    pending,
    pendingWithoutIssue,
    activePending,
    malformedCreatedResults: createdEntries.length - createdResults.length,
    hasRetryableOperation,
    canRetry: hasRetryableOperation &&
      activePending.length === 0 &&
      !hasUnconfirmedCreateFailure &&
      !hasRecoveryFailure
  };
}
