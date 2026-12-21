import { createHash, randomUUID } from "node:crypto";

import {
  MAX_APPROVED_CLUSTERS_PER_INVOCATION,
  validateApprovalRequest,
  validateDashboardRequest
} from "../shared/contracts.mjs";

const SNAPSHOT_TTL_MS = 30 * 60 * 1000;
const APPROVAL_LEASE_MS = 5 * 60 * 1000;
const APPROVAL_RECORD_SCHEMA_VERSION = 2;
const APPROVAL_TOMBSTONE_SCHEMA_VERSION = 3;
const APPROVAL_RETENTION_MS = 90 * 24 * 60 * 60 * 1000;
const APPROVAL_RETENTION_BATCH_SIZE = 100;
const APPROVAL_KEY_PREFIX = "efo:approval:";

function requireContext(context) {
  const accountId = context?.accountId;
  const cloudId = context?.cloudId;
  if (typeof accountId !== "string" || !accountId ||
      typeof cloudId !== "string" || !cloudId) {
    throw new Error("A signed-in Jira user and site context are required.");
  }
  return { accountId, cloudId };
}

function scopedKey(kind, context, id) {
  const identity = JSON.stringify([
    String(kind),
    String(context.cloudId),
    String(context.accountId),
    String(id)
  ]);
  return "efo:" + kind + ":" + createHash("sha256").update(identity).digest("hex");
}

function approvalKey(cloudId, targetProjectKey, clusterId) {
  const reservationScope = JSON.stringify([
    String(cloudId),
    String(targetProjectKey),
    String(clusterId)
  ]);
  const digest = createHash("sha256").update(reservationScope).digest("hex");
  return "efo:approval:" + digest;
}

function adfDocument(paragraphs) {
  return {
    type: "doc",
    version: 1,
    content: paragraphs.map((value) => ({
      type: "paragraph",
      content: [{ type: "text", text: String(value) }]
    }))
  };
}

function markerForCluster(clusterId) {
  return "efo-" + String(clusterId).toLowerCase().replace(/[^a-z0-9-]+/gu, "-").slice(0, 220);
}

function developerLabel(developer) {
  if (!developer) return "Not available";
  if (developer.displayName && developer.accountId) {
    return developer.displayName + " (" + developer.accountId + ")";
  }
  return developer.displayName || developer.accountId || "Not available";
}

function formatExecutionPack(cluster, snapshot, recommendation, owner, summary) {
  const selectedDeveloper = snapshot.developerSummaries.find(
    (item) => item.accountId === owner.accountId
  );
  const customerKeys = Array.isArray(cluster.customerIssueKeys) ? cluster.customerIssueKeys : [];
  const terms = Array.isArray(cluster.sharedTerms) ? cluster.sharedTerms : [];
  const historicalKeys = Array.isArray(recommendation.relatedHistoricalIssueKeys)
    ? recommendation.relatedHistoricalIssueKeys
    : [];

  return adfDocument([
    summary,
    "Recurring customer problem: " + (cluster.title ?? "Unspecified problem cluster"),
    "Customer issues: " + (customerKeys.length ? customerKeys.join(", ") : "None recorded"),
    "Analysis scope: " + snapshot.scope.customerProjectKeys.join(", ") +
      " → " + snapshot.scope.engineeringProjectKeys.join(", ") +
      " over " + snapshot.scope.lookbackDays + " days.",
    "Cluster evidence: " + (cluster.clusterExplanation ?? cluster.coverageExplanation ?? "No additional explanation was returned."),
    "Shared terms: " + (terms.length ? terms.join(", ") : "None"),
    "Original recommended developer: " + developerLabel(recommendation.chosenDeveloper),
    "Historical assignment evidence supporting the original recommendation: " +
      (historicalKeys.length ? historicalKeys.join(", ") : "None recorded"),
    "Manager-selected final owner: " + developerLabel(owner),
    "Recorded unresolved assigned work for the manager-selected final owner at analysis time: " +
      (selectedDeveloper?.openAssignedIssueCount ?? "Not available"),
    "Recorded overdue assigned work for the manager-selected final owner at analysis time: " +
      (selectedDeveloper?.overdueAssignedIssueCount ?? "Not available"),
    "Proposed next action: Review the linked customer reports, confirm the failure mode and record the investigation outcome."
  ]);
}

function linkTypeMatches(type, name) {
  const expected = String(name).trim().toLowerCase();
  return [type?.name, type?.inward, type?.outward].some(
    (value) => typeof value === "string" && value.trim().toLowerCase() === expected
  );
}

function approvalIntentSignature(intent) {
  return JSON.stringify({
    projectKey: intent.projectKey,
    issueTypeId: intent.issueTypeId,
    summary: intent.summary,
    assigneeAccountId: intent.assigneeAccountId,
    linkTypeName: String(intent.linkTypeName).trim().toLowerCase(),
    customerIssueKeys: [...(intent.customerIssueKeys ?? [])].sort()
  });
}

function sameApprovalIntent(savedIntent, submittedIntent) {
  return Boolean(savedIntent) &&
    approvalIntentSignature(savedIntent) === approvalIntentSignature(submittedIntent);
}

function isSupportedApprovalRecord(record) {
  return record !== null && typeof record === "object" &&
    !Array.isArray(record) &&
    record.schemaVersion === APPROVAL_RECORD_SCHEMA_VERSION;
}

function addUnsupportedApprovalSchemaFailure(clusterId, response) {
  response.failures.push({
    clusterId,
    stage: "reservation",
    code: "unsupported_approval_schema_version",
    message: "The saved approval operation uses an unsupported schema version. It was not reused or recovered."
  });
}

function isApprovalTombstone(record, operationKey) {
  const expectedKeys = [
    "completedAt",
    "operationHash",
    "recordType",
    "schemaVersion",
    "status"
  ];
  if (!record || typeof record !== "object" || Array.isArray(record)) return false;
  const keys = Object.keys(record).sort();
  if (JSON.stringify(keys) !== JSON.stringify(expectedKeys)) return false;
  const operationHash = operationKey.startsWith(APPROVAL_KEY_PREFIX)
    ? operationKey.slice(APPROVAL_KEY_PREFIX.length)
    : "";
  return record.schemaVersion === APPROVAL_TOMBSTONE_SCHEMA_VERSION &&
    record.recordType === "deduplication_tombstone" &&
    record.status === "completed" &&
    /^[a-f0-9]{64}$/u.test(operationHash) &&
    record.operationHash === operationHash &&
    typeof record.completedAt === "string" &&
    Number.isFinite(Date.parse(record.completedAt));
}

function addRedactedAlreadyProcessedResponse(clusterId, response) {
  response.created.push({
    clusterId,
    status: "completed",
    alreadyProcessed: true,
    redacted: true
  });
}

function addCompactedAlreadyProcessedResponse(clusterId, response) {
  response.created.push({
    clusterId,
    status: "completed",
    alreadyProcessed: true,
    redacted: true
  });
}

function intentConflict(saved, submitted, response) {
  if (!saved) {
    response.failures.push({
      clusterId: submitted.clusterId,
      stage: "reservation",
      code: "approval_claim_race",
      message: "The approval reservation changed during the claim. Retry to read its current state."
    });
    return;
  }
  const existingIntent = {
    projectKey: saved.intent?.projectKey ?? null,
    issueTypeId: saved.intent?.issueTypeId ?? null,
    summary: saved.intent?.summary ?? null,
    assigneeAccountId: saved.intent?.assigneeAccountId ?? null,
    linkTypeName: saved.intent?.linkTypeName ?? null,
    customerIssueKeys: [...(saved.intent?.customerIssueKeys ?? [])]
  };
  const submittedIntent = {
    projectKey: submitted.projectKey ?? null,
    issueTypeId: submitted.issueTypeId ?? null,
    summary: submitted.summary ?? null,
    assigneeAccountId: submitted.assigneeAccountId ?? null,
    linkTypeName: submitted.linkTypeName ?? null,
    customerIssueKeys: [...(submitted.customerIssueKeys ?? [])]
  };
  const normalizeIntentField = (field, value) => {
    if (field === "linkTypeName") return String(value ?? "").trim().toLowerCase();
    if (field === "customerIssueKeys") return [...(value ?? [])].sort();
    return value;
  };
  const changedFields = Object.keys(existingIntent)
    .filter((field) => JSON.stringify(normalizeIntentField(field, existingIntent[field])) !==
      JSON.stringify(normalizeIntentField(field, submittedIntent[field])))
    .map((field) => ({
      field,
      savedValue: existingIntent[field],
      submittedValue: submittedIntent[field]
    }));
  const message = "This cluster already has an approval operation with a different saved intent. The existing approval intent remains authoritative; the newly submitted selection was not applied.";
  const conflict = {
    clusterId: saved.clusterId,
    code: "approval_intent_conflict",
    message,
    existingIntent,
    submittedIntent,
    changedFields,
    existingIssueKey: saved.issueKey ?? null,
    existingStatus: saved.status
  };
  response.conflicts.push(conflict);
  response.failures.push({
    clusterId: saved.clusterId,
    stage: "intent",
    code: "approval_intent_conflict",
    message,
    existingIntent,
    submittedIntent,
    changedFields
  });
  addOperationToResponse(saved, response, saved.status === "completed");
}

function operationResult(record, alreadyProcessed = false) {
  const linkResults = Array.isArray(record.links?.results) ? record.links.results : [];
  const linkedCustomerIssueKeys = linkResults
    .filter((item) => item.success)
    .map((item) => item.customerIssueKey);
  const failedCustomerIssueLinks = linkResults
    .filter((item) => !item.success);

  return {
    clusterId: record.clusterId,
    issueKey: record.issueKey,
    issueUrl: record.issueUrl,
    assigneeAccountId: record.intent?.assigneeAccountId,
    creation: record.creation,
    assignment: record.assignment?.result ?? {
      success: false,
      issueKey: record.issueKey,
      assigneeAccountId: record.intent?.assigneeAccountId,
      pending: true
    },
    links: record.links,
    linkedCustomerIssueKeys,
    failedCustomerIssueLinks,
    status: record.status,
    alreadyProcessed
  };
}

function addOperationToResponse(record, response, alreadyProcessed = false) {
  if (record.issueKey) response.created.push(operationResult(record, alreadyProcessed));

  if (record.creation?.status === "failed") {
    response.failures.push({
      clusterId: record.clusterId,
      stage: "create",
      code: record.creation.code ?? "jira_create_failed",
      message: record.creation.message ?? "Jira issue creation did not complete."
    });
  } else if (record.creation?.status === "needs_reconciliation") {
    response.failures.push({
      clusterId: record.clusterId,
      stage: "reconcile",
      code: record.creation.code ?? "jira_create_outcome_unknown",
      message: record.creation.message ?? "The original Jira create outcome is unknown. The marker must be reconciled before any further create attempt."
    });
  }

  if (record.assignment?.result?.success === false &&
      record.assignment.status !== "in_progress") {
    response.failures.push({
      clusterId: record.clusterId,
      stage: "assign",
      code: record.assignment.result.code ?? "jira_assignment_failed",
      message: record.assignment.result.message ?? "The issue was created but assignment did not complete."
    });
  }

  for (const failure of record.links?.results ?? []) {
    if (!failure.success) {
      response.failures.push({
        clusterId: record.clusterId,
        stage: "link",
        code: failure.code ?? "jira_link_failed",
        message: failure.message ?? ("Could not link " + failure.customerIssueKey + "."),
        customerIssueKey: failure.customerIssueKey
      });
    }
  }

  if (record.status !== "completed") {
    response.pending.push({
      clusterId: record.clusterId,
      status: record.status,
      issueKey: record.issueKey,
      leaseExpiresAt: record.leaseExpiresAt,
      originalAssigneeAccountId: record.intent?.assigneeAccountId,
      creation: {
        status: record.creation?.status ?? "pending",
        outcomeUnknown: record.creation?.outcomeUnknown === true,
        reconciliationRequired: record.creation?.reconciliationRequired === true,
        code: record.creation?.code ?? null,
        message: record.creation?.message ?? null
      },
      note: "This approval is reserved or needs recovery. A retry will resume the saved manager-approved operation."
    });
  }
}

export async function runApprovalRetentionPages(
  compactExpiredApprovals,
  { before, limit = 100 } = {}
) {
  if (typeof compactExpiredApprovals !== "function") {
    throw new TypeError("compactExpiredApprovals must be a function.");
  }
  if (typeof before !== "string" || !Number.isFinite(Date.parse(before))) {
    throw new TypeError("before must be a valid timestamp.");
  }
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError("limit must be a positive integer.");
  }

  let examined = 0;
  let compacted = 0;
  let cursor;
  const seenCursors = new Set();
  do {
    const page = await compactExpiredApprovals({ before, limit, cursor });
    if (!page || !Number.isInteger(page.examined) ||
        !Number.isInteger(page.compacted) ||
        page.examined < 0 || page.compacted < 0) {
      throw new TypeError("The retention compactor returned an invalid page result.");
    }
    examined += page.examined;
    compacted += page.compacted;
    const nextCursor = page.nextCursor;
    if (nextCursor == null || nextCursor === "") break;
    const cursorKey = typeof nextCursor === "string"
      ? nextCursor
      : JSON.stringify(nextCursor);
    if (seenCursors.has(cursorKey)) {
      throw new Error("The retention compactor returned a repeated cursor.");
    }
    seenCursors.add(cursorKey);
    cursor = nextCursor;
  } while (cursor);

  return { examined, compacted };
}

export function createResolverHandlers({
  adapter,
  analyze,
  store,
  createId = randomUUID,
  now = () => Date.now()
}) {
  if (!adapter || typeof analyze !== "function" || !store ||
      typeof store.get !== "function" || typeof store.set !== "function" ||
      typeof store.getApproval !== "function" ||
      typeof store.claimApproval !== "function" ||
      typeof store.updateApproval !== "function" ||
      typeof store.compactApprovalRecord !== "function" ||
      typeof store.compactExpiredApprovals !== "function" ||
      typeof adapter.reconcileEngineeringIssue !== "function") {
    throw new TypeError("Adapter, analysis function, approval-capable key-value store and Jira marker reconciliation method are required.");
  }

  async function getProjectOptions(payload = {}) {
    const query = typeof payload.query === "string" ? payload.query.trim() : "";
    return adapter.listProjects({ query });
  }

  async function getAssignableUsers(payload = {}) {
    if (typeof payload.projectKey !== "string" || !payload.projectKey.trim()) {
      throw new TypeError("projectKey must be a non-empty string.");
    }
    return adapter.listAssignableUsers({
      projectKey: payload.projectKey.trim(),
      query: typeof payload.query === "string" ? payload.query.trim() : ""
    });
  }

  async function getProjectCreationMetadata(payload = {}) {
    if (typeof payload.projectKey !== "string" || !payload.projectKey.trim()) {
      throw new TypeError("projectKey must be a non-empty string.");
    }
    const projectKey = payload.projectKey.trim();
    const [types, links] = await Promise.all([
      adapter.listIssueTypes({ projectKey }),
      adapter.listIssueLinkTypes()
    ]);
    return {
      issueTypes: types.issueTypes,
      linkTypes: links.linkTypes,
      truncated: Boolean(types.truncated),
      warnings: [...(types.warnings ?? [])]
    };
  }

  async function getDashboardData(payload, invocationContext) {
    const scope = validateDashboardRequest(payload);
    const identity = requireContext(invocationContext);
    await store.compactExpiredApprovals({
      before: new Date(now() - APPROVAL_RETENTION_MS).toISOString(),
      limit: APPROVAL_RETENTION_BATCH_SIZE
    });
    const source = await adapter.fetchDashboardIssues(scope);
    const result = analyze({
      customerIssues: source.customerIssues,
      engineeringIssues: source.engineeringIssues,
      historicalIssues: source.historicalIssues,
      activeWorkIssues: source.activeWorkIssues,
      developers: source.developers,
      asOf: new Date(now()).toISOString().slice(0, 10)
    });

    const analysisComplete = source.coverage?.analysisComplete === true;
    const clusters = result.clusters.map((cluster) => {
      if (analysisComplete || cluster.coverageStatus !== "uncovered") return cluster;
      return {
        ...cluster,
        coverageStatus: "incomplete",
        coverageExplanation: "No match was found, but Jira retrieval was incomplete. Do not treat this as an uncovered problem."
      };
    });
    const analysisId = createId();
    const generatedAt = new Date(now()).toISOString();
    const recommendations = analysisComplete ? result.recommendations : [];
    const response = {
      analysisId,
      generatedAt,
      scope,
      coverage: source.coverage,
      clusters,
      developerSummaries: result.developerSummaries,
      recommendations
    };
    const snapshot = {
      schemaVersion: 1,
      ...response,
      accountId: identity.accountId,
      cloudId: identity.cloudId,
      expiresAt: now() + SNAPSHOT_TTL_MS
    };
    await store.set(scopedKey("analysis", identity, analysisId), snapshot);
    return response;
  }

  async function processApproval(operationKey, claimedRecord, reservationToken) {
    let record = claimedRecord;

    async function persist(patch, leaseExpiresAt = now() + APPROVAL_LEASE_MS) {
      const next = {
        ...record,
        ...patch,
        reservationToken,
        leaseExpiresAt,
        updatedAt: new Date(now()).toISOString()
      };
      const updated = await store.updateApproval(operationKey, reservationToken, next);
      if (!updated) {
        throw new Error("This approval reservation was superseded. The current operation was left unchanged; retry to read its latest state.");
      }
      record = next;
      return record;
    }

    async function saveCreatedIssue(issue, recoveredFromMarker = false) {
      if (!issue?.key) throw new Error("Jira marker reconciliation returned no issue key.");
      const issueUrl = typeof issue.issueUrl === "string" && issue.issueUrl.trim()
        ? issue.issueUrl
        : undefined;
      await persist({
        status: "created",
        issueKey: issue.key,
        issueUrl,
        creation: {
          status: "succeeded",
          issueKey: issue.key,
          issueUrl,
          reused: Boolean(issue.reused || recoveredFromMarker),
          recoveredFromMarker,
          idempotencyMarker: issue.idempotencyMarker ?? record.intent.idempotencyMarker
        },
        assignment: record.assignment ?? { status: "pending" },
        links: record.links ?? { status: "pending", results: [] },
        lastError: undefined
      });
    }

    if (!record.issueKey) {
      const mustReconcile = record.creation?.status === "in_progress" ||
        record.creation?.status === "needs_reconciliation" ||
        record.status === "creating" ||
        record.status === "reconciling" ||
        record.creation?.outcomeUnknown === true ||
        record.creation?.reconciliationRequired === true ||
        record.creation?.code === "jira_duplicate_marker";

      if (mustReconcile) {
        await persist({ status: "reconciling" });
        let reconciliation;
        try {
          reconciliation = await adapter.reconcileEngineeringIssue({
            projectKey: record.intent.projectKey,
            idempotencyMarker: record.intent.idempotencyMarker
          });
        } catch (error) {
          reconciliation = {
            status: "inconclusive",
            code: error.code ?? "jira_marker_search_inconclusive",
            message: error.message,
            outcomeUnknown: error.outcomeUnknown === true,
            reconciliationRequired: error.reconciliationRequired === true
          };
        }

        if (reconciliation?.status !== "found" || !reconciliation.issue?.key) {
          const message = reconciliation?.message ??
            "No matching Jira issue is visible yet. Marker search is eventually consistent, so a new issue will not be created automatically.";
          const reconciliationRequired = record.creation?.reconciliationRequired === true ||
            record.creation?.code === "jira_duplicate_marker" ||
            reconciliation?.reconciliationRequired === true ||
            reconciliation?.code === "jira_duplicate_marker";
          const outcomeUnknown = record.creation?.outcomeUnknown === true ||
            reconciliation?.outcomeUnknown === true;
          await persist({
            status: "needs_reconciliation",
            creation: {
              status: "needs_reconciliation",
              outcomeUnknown,
              reconciliationRequired,
              code: reconciliation?.code ?? "jira_marker_not_visible",
              message
            },
            lastError: message
          }, now() - 1);
          return record;
        }

        await saveCreatedIssue(reconciliation.issue, true);
      } else {
        await persist({
          status: "creating",
          creation: {
            status: "in_progress",
            idempotencyMarker: record.intent.idempotencyMarker,
            createAttemptStartedAt: new Date(now()).toISOString()
          },
          lastError: undefined
        });

        let issue;
        try {
          issue = await adapter.createEngineeringIssue({
            projectKey: record.intent.projectKey,
            issueTypeId: record.intent.issueTypeId,
            summary: record.intent.summary,
            description: record.intent.description,
            idempotencyMarker: record.intent.idempotencyMarker
          });
          if (!issue?.key) {
            const error = new Error("Jira returned no issue key after the create request.");
            error.outcomeUnknown = true;
            error.code = "jira_create_response_missing_key";
            throw error;
          }
        } catch (error) {
          const outcomeUnknown = error?.outcomeUnknown === true;
          const reconciliationRequired = error?.reconciliationRequired === true;
          const requiresReconciliation = outcomeUnknown || reconciliationRequired;
          const message = error.message || "Jira issue creation did not complete.";
          await persist({
            status: requiresReconciliation ? "needs_reconciliation" : "partial",
            creation: {
              status: requiresReconciliation ? "needs_reconciliation" : "failed",
              outcomeUnknown,
              reconciliationRequired,
              code: error.code ?? (requiresReconciliation ? "jira_create_reconciliation_required" : "jira_create_failed"),
              message
            },
            lastError: message
          }, now() - 1);
          return record;
        }

        // Persist the returned issue key before any assignment or link write.
        // If this write fails or the invocation is interrupted, the durable
        // "in_progress" marker forces marker reconciliation on the next run.
        await saveCreatedIssue(issue, false);
      }
    }

    if (record.assignment?.result?.success !== true) {
      await persist({
        status: "assigning",
        assignment: {
          status: "in_progress",
          assigneeAccountId: record.intent.assigneeAccountId
        }
      });

      let assignment;
      try {
        assignment = await adapter.assignIssue({
          issueKey: record.issueKey,
          assigneeAccountId: record.intent.assigneeAccountId
        });
      } catch (error) {
        assignment = {
          issueKey: record.issueKey,
          assigneeAccountId: record.intent.assigneeAccountId,
          success: false,
          code: error.code ?? "jira_assignment_failed",
          message: error.message
        };
      }

      await persist({
        status: "assigned",
        assignment: {
          status: assignment.success ? "succeeded" : "failed",
          result: assignment
        },
        lastError: assignment.success ? undefined : (assignment.message || "Jira assignment did not complete.")
      });
    }

    if (record.links?.status !== "succeeded") {
      await persist({
        status: "linking",
        links: {
          status: "in_progress",
          results: record.links?.results ?? []
        }
      });

      let linkResults;
      try {
        linkResults = await adapter.linkCustomerIssues({
          engineeringIssueKey: record.issueKey,
          customerIssueKeys: record.intent.customerIssueKeys,
          linkTypeName: record.intent.linkTypeName
        });
        if (!Array.isArray(linkResults)) throw new Error("Jira returned an invalid issue-link result.");
      } catch (error) {
        linkResults = record.intent.customerIssueKeys.map((customerIssueKey) => ({
          customerIssueKey,
          success: false,
          code: error.code ?? "jira_link_failed",
          message: error.message
        }));
      }

      const allLinksSucceeded = record.intent.customerIssueKeys.every((customerIssueKey) =>
        linkResults.some((item) => item.customerIssueKey === customerIssueKey && item.success)
      );
      await persist({
        status: "linking",
        links: {
          status: allLinksSucceeded ? "succeeded" : "partial",
          results: linkResults
        },
        lastError: allLinksSucceeded ? undefined : "One or more customer issue links did not complete."
      });
    }

    const assignmentSucceeded = record.assignment?.result?.success === true;
    const linksSucceeded = record.links?.status === "succeeded";
    const completed = assignmentSucceeded && linksSucceeded;
    await persist({
      status: completed ? "completed" : "partial",
      completedAt: completed ? new Date(now()).toISOString() : undefined,
      lastError: completed ? undefined : "Assignment or one or more issue links need recovery."
    }, completed ? 0 : now() - 1);

    return record;
  }

  async function approveRecommendations(payload, invocationContext) {
    const request = validateApprovalRequest(payload);
    const identity = requireContext(invocationContext);
    const response = { created: [], failures: [], pending: [], conflicts: [] };
    try {
      await store.compactExpiredApprovals({
        before: new Date(now() - APPROVAL_RETENTION_MS).toISOString(),
        limit: APPROVAL_RETENTION_BATCH_SIZE
      });
    } catch {
      response.failures.push({
        stage: "retention",
        code: "approval_retention_failed",
        message: "Approval retention checks could not complete. Retry the request; no saved approval result was returned."
      });
      return response;
    }
    if (request.approvedClusters.length > MAX_APPROVED_CLUSTERS_PER_INVOCATION) {
      response.failures.push({
        stage: "validation",
        code: "approval_cluster_limit_exceeded",
        message: "Approve no more than " + MAX_APPROVED_CLUSTERS_PER_INVOCATION +
          " cluster per invocation. Submit additional clusters in separate approval requests.",
        maxApprovedClusters: MAX_APPROVED_CLUSTERS_PER_INVOCATION,
        submittedClusterCount: request.approvedClusters.length,
        clusterIds: request.approvedClusters.map((item) => item.clusterId)
      });
      return response;
    }
    let snapshot;
    let metadataAndUsers;

    async function authorizeSavedIssue(record, response, clusterId) {
      if (!record?.issueKey) {
        if (record?.originatingAccountId === identity.accountId) return true;
        addRedactedAlreadyProcessedResponse(clusterId, response);
        return false;
      }
      try {
        const result = await adapter.checkEngineeringIssueVisibility({
          issueKey: record.issueKey
        });
        const validVisibleResult = result &&
          typeof result === "object" &&
          !Array.isArray(result) &&
          Object.getPrototypeOf(result) === Object.prototype &&
          result.visible === true &&
          Object.keys(result).length === 1;
        if (validVisibleResult) return true;
      } catch {
        // Authorization failures must not reveal stored issue details.
      }
      addRedactedAlreadyProcessedResponse(clusterId, response);
      return false;
    }

    async function compactExpiredCompletedRecord(operationKey, record) {
      if (record?.schemaVersion !== APPROVAL_RECORD_SCHEMA_VERSION ||
          record.status !== "completed") {
        return record;
      }
      const completedAt = Date.parse(record.completedAt);
      if (!Number.isFinite(completedAt)) {
        throw new Error("Completed approval record has no valid completion timestamp.");
      }
      if (completedAt > now() - APPROVAL_RETENTION_MS) return record;
      const result = await store.compactApprovalRecord(operationKey, {
        completedAt: record.completedAt,
        before: new Date(now() - APPROVAL_RETENTION_MS).toISOString()
      });
      return result?.record ?? result;
    }

    async function getSnapshot() {
      if (snapshot) return snapshot;
      const analysisKey = scopedKey("analysis", identity, request.analysisId);
      snapshot = await store.get(analysisKey);
      if (!snapshot || snapshot.schemaVersion !== 1 ||
          snapshot.analysisId !== request.analysisId) {
        throw new Error("The analysis snapshot was not found. Run the analysis again.");
      }
      if (snapshot.accountId !== identity.accountId || snapshot.cloudId !== identity.cloudId) {
        throw new Error("This analysis belongs to a different Jira user or site.");
      }
      if (!Number.isFinite(snapshot.expiresAt) || snapshot.expiresAt <= now()) {
        throw new Error("The analysis snapshot has expired. Run the analysis again.");
      }
      if (snapshot.coverage?.analysisComplete !== true) {
        throw new Error("Incomplete analysis cannot be approved for Jira issue creation.");
      }
      if (snapshot.scope.targetProjectKey !== request.targetProjectKey) {
        throw new Error("The target project does not match the analyzed project scope.");
      }
      return snapshot;
    }

    async function getMetadataAndUsers() {
      if (metadataAndUsers) return metadataAndUsers;
      metadataAndUsers = Promise.all([
        getProjectCreationMetadata({ projectKey: request.targetProjectKey }),
        adapter.listAssignableUsers({ projectKey: request.targetProjectKey })
      ]).then(([metadata, assignableResult]) => {
        if (metadata.truncated) {
          throw new Error("Jira issue-type metadata is incomplete. Refresh the project metadata before approval.");
        }
        if (!metadata.issueTypes.some((type) => type.id === request.issueTypeId)) {
          throw new Error("The selected issue type is not available for creation in the target project.");
        }
        if (!metadata.linkTypes.some((type) => linkTypeMatches(type, request.linkTypeName))) {
          throw new Error("The selected issue link type is not configured on this Jira site.");
        }
        return new Map(assignableResult.users.map((user) => [user.accountId, user]));
      });
      return metadataAndUsers;
    }

    for (const approved of request.approvedClusters) {
      const operationKey = approvalKey(identity.cloudId, request.targetProjectKey, approved.clusterId);
      let analysis;
      let cluster;
      let recommendation;
      let owner;
      let submittedIntent;

      // Validate every manager's own snapshot and submitted intent even when
      // another manager has already reserved this site/project/cluster.
      try {
        analysis = await getSnapshot();
        cluster = analysis.clusters.find((item) => item.id === approved.clusterId);
        recommendation = analysis.recommendations.find((item) => item.clusterId === approved.clusterId);
        if (!cluster || cluster.coverageStatus !== "uncovered" ||
            recommendation?.evidenceStatus !== "supported") {
          response.failures.push({
            clusterId: approved.clusterId,
            stage: "validation",
            code: "cluster_not_approvable",
            message: "Only uncovered clusters with a supported owner recommendation can be approved."
          });
          continue;
        }

        const usersById = await getMetadataAndUsers();
        owner = usersById.get(approved.assigneeAccountId);
        if (!owner || owner.active === false) {
          response.failures.push({
            clusterId: approved.clusterId,
            stage: "validation",
            code: "assignee_not_assignable",
            message: "The selected owner is not in the current project's assignable-user list."
          });
          continue;
        }

        submittedIntent = {
          projectKey: request.targetProjectKey,
          issueTypeId: request.issueTypeId,
          summary: approved.summary,
          assigneeAccountId: owner.accountId,
          linkTypeName: request.linkTypeName,
          customerIssueKeys: Array.isArray(cluster.customerIssueKeys) ? cluster.customerIssueKeys : [],
          idempotencyMarker: cluster.id
        };
      } catch (error) {
        response.failures.push({
          clusterId: approved.clusterId,
          stage: "validation",
          code: error.code ?? "approval_validation_failed",
          message: error.message
        });
        continue;
      }

      let existing = await store.getApproval(operationKey);
      if (existing) {
        try {
          existing = await compactExpiredCompletedRecord(operationKey, existing);
        } catch {
          response.failures.push({
            clusterId: approved.clusterId,
            stage: "retention",
            code: "approval_retention_failed",
            message: "The saved approval retention check could not complete. No saved result was returned."
          });
          continue;
        }
        if (isApprovalTombstone(existing, operationKey)) {
          addCompactedAlreadyProcessedResponse(approved.clusterId, response);
          continue;
        }
        if (!isSupportedApprovalRecord(existing)) {
          addUnsupportedApprovalSchemaFailure(approved.clusterId, response);
          continue;
        }
        if (!(await authorizeSavedIssue(existing, response, approved.clusterId))) {
          continue;
        }
        if (!sameApprovalIntent(existing.intent, submittedIntent)) {
          intentConflict(existing, submittedIntent, response);
          continue;
        }

        if (existing.status === "completed") {
          addOperationToResponse(existing, response, true);
          continue;
        }

        if (existing.leaseExpiresAt > now()) {
          addOperationToResponse(existing, response);
          continue;
        }
      }

      let record;
      let reservationToken = createId();
      if (existing) {
        const recoveryRecord = {
          ...existing,
          status: "recovering",
          reservationToken,
          reservedByAccountId: identity.accountId,
          leaseExpiresAt: now() + APPROVAL_LEASE_MS,
          updatedAt: new Date(now()).toISOString()
        };
        const claim = await store.claimApproval(operationKey, recoveryRecord, { now: now() });
        if (!claim.claimed) {
          let current = claim.record ?? existing;
          try {
            current = await compactExpiredCompletedRecord(operationKey, current);
          } catch {
            response.failures.push({
              clusterId: approved.clusterId,
              stage: "retention",
              code: "approval_retention_failed",
              message: "The saved approval retention check could not complete. No saved result was returned."
            });
            continue;
          }
          if (isApprovalTombstone(current, operationKey)) {
            addCompactedAlreadyProcessedResponse(approved.clusterId, response);
            continue;
          }
          if (!isSupportedApprovalRecord(current)) {
            addUnsupportedApprovalSchemaFailure(approved.clusterId, response);
            continue;
          }
          if (!(await authorizeSavedIssue(current, response, approved.clusterId))) {
            continue;
          }
          if (!sameApprovalIntent(current.intent, submittedIntent)) {
            intentConflict(current, submittedIntent, response);
          } else {
            addOperationToResponse(current, response, current.status === "completed");
          }
          continue;
        }
        record = claim.record ?? recoveryRecord;
        if (isApprovalTombstone(record, operationKey)) {
          addCompactedAlreadyProcessedResponse(approved.clusterId, response);
          continue;
        }
        if (!isSupportedApprovalRecord(record)) {
          addUnsupportedApprovalSchemaFailure(approved.clusterId, response);
          continue;
        }
        if (!(await authorizeSavedIssue(record, response, approved.clusterId))) {
          continue;
        }
        reservationToken = record.reservationToken;
      } else {
        const initialRecord = {
          schemaVersion: APPROVAL_RECORD_SCHEMA_VERSION,
          cloudId: identity.cloudId,
          originatingAccountId: identity.accountId,
          clusterId: cluster.id,
          analysisId: analysis.analysisId,
          targetProjectKey: request.targetProjectKey,
          status: "reserved",
          reservationToken,
          reservedByAccountId: identity.accountId,
          leaseExpiresAt: now() + APPROVAL_LEASE_MS,
          createdAt: new Date(now()).toISOString(),
          updatedAt: new Date(now()).toISOString(),
          intent: {
            ...submittedIntent,
            description: formatExecutionPack(cluster, analysis, recommendation, owner, approved.summary),
            assigneeDisplayName: owner.displayName
          },
          creation: { status: "pending" },
          assignment: { status: "pending" },
          links: { status: "pending", results: [] }
        };
        const claim = await store.claimApproval(operationKey, initialRecord, { now: now() });
        if (!claim.claimed) {
          let current = claim.record;
          try {
            current = await compactExpiredCompletedRecord(operationKey, current);
          } catch {
            response.failures.push({
              clusterId: approved.clusterId,
              stage: "retention",
              code: "approval_retention_failed",
              message: "The saved approval retention check could not complete. No saved result was returned."
            });
            continue;
          }
          if (isApprovalTombstone(current, operationKey)) {
            addCompactedAlreadyProcessedResponse(approved.clusterId, response);
            continue;
          }
          if (!isSupportedApprovalRecord(current)) {
            addUnsupportedApprovalSchemaFailure(approved.clusterId, response);
            continue;
          }
          if (!(await authorizeSavedIssue(current, response, approved.clusterId))) {
            continue;
          }
          if (!sameApprovalIntent(current?.intent, submittedIntent)) {
            intentConflict(current, submittedIntent, response);
          } else {
            addOperationToResponse(current, response, current?.status === "completed");
          }
          continue;
        }
        record = claim.record ?? initialRecord;
        if (isApprovalTombstone(record, operationKey)) {
          addCompactedAlreadyProcessedResponse(approved.clusterId, response);
          continue;
        }
        if (!isSupportedApprovalRecord(record)) {
          addUnsupportedApprovalSchemaFailure(approved.clusterId, response);
          continue;
        }
        if (!(await authorizeSavedIssue(record, response, approved.clusterId))) {
          continue;
        }
      }

      try {
        const processed = await processApproval(operationKey, record, reservationToken);
        addOperationToResponse(processed, response);
      } catch (error) {
        response.failures.push({
          clusterId: record.clusterId,
          stage: "recovery",
          code: error.code ?? "approval_recovery_failed",
          message: error.message
        });
      }
    }

    return response;
  }


  return {
    getProjectOptions,
    getAssignableUsers,
    getProjectCreationMetadata,
    getDashboardData,
    approveRecommendations
  };
}
