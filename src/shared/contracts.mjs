/**
 * Shared runtime constants and request validation for Engineering Flow Orchestrator.
 *
 * Public payload shapes and data ownership are documented in
 * docs/IMPLEMENTATION_CONTRACT.md.
 */

/**
 * Coverage states produced by the analysis engine or resolver.
 * @type {Readonly<{
 *   CONFIRMED: "confirmed",
 *   POSSIBLE: "possible",
 *   UNCOVERED: "uncovered",
 *   INSUFFICIENT_EVIDENCE: "insufficient_evidence",
 *   INCOMPLETE: "incomplete"
 * }>}
 */
export const COVERAGE_STATUS = Object.freeze({
  CONFIRMED: "confirmed",
  POSSIBLE: "possible",
  UNCOVERED: "uncovered",
  INSUFFICIENT_EVIDENCE: "insufficient_evidence",
  INCOMPLETE: "incomplete"
});

export const DEFAULT_LOOKBACK_DAYS = 90;
export const MAX_LOOKBACK_DAYS = 365;
export const MAX_PROJECTS_PER_RUN = 4;
export const MAX_APPROVED_CLUSTERS_PER_INVOCATION = 1;

/**
 * @typedef {object} DashboardRequest
 * @property {string[]} customerProjectKeys
 * @property {string[]} engineeringProjectKeys
 * @property {string} targetProjectKey
 * @property {number} lookbackDays
 */

/**
 * @typedef {object} ApprovedCluster
 * @property {string} clusterId
 * @property {string} assigneeAccountId
 * @property {string} summary
 */

/**
 * @typedef {object} ApprovalRequest
 * @property {string} analysisId
 * @property {string} targetProjectKey
 * @property {string} issueTypeId
 * @property {string} linkTypeName
 * @property {ApprovedCluster[]} approvedClusters
 */

/**
 * Persisted creation state exposed by the approval resolver.
 *
 * The two outcome flags are independent. A known duplicate marker can require
 * reconciliation while the result of the create request itself is known.
 *
 * @typedef {object} ApprovalCreationOutcome
 * @property {string} status
 * @property {boolean} [outcomeUnknown]
 * @property {boolean} [reconciliationRequired]
 * @property {string|null} [code]
 * @property {string|null} [message]
 * @property {string} [issueKey]
 * @property {string} [issueUrl]
 * @property {boolean} [reused]
 * @property {boolean} [recoveredFromMarker]
 * @property {string} [idempotencyMarker]
 */

/**
 * Canonical creation state included on every pending approval entry.
 *
 * @typedef {object} PendingCreationOutcome
 * @property {string} status
 * @property {boolean} outcomeUnknown
 * @property {boolean} reconciliationRequired
 * @property {string|null} code
 * @property {string|null} message
 */

/**
 * A saved Jira issue operation. Incomplete operations can also appear once in
 * pending[]; both entries describe the same cluster operation.
 *
 * @typedef {object} ApprovalOperationResult
 * @property {string} clusterId
 * @property {string} issueKey
 * @property {string} [issueUrl]
 * @property {string} [assigneeAccountId]
 * @property {ApprovalCreationOutcome} creation
 * @property {object} assignment
 * @property {object} [links]
 * @property {string[]} linkedCustomerIssueKeys
 * @property {object[]} failedCustomerIssueLinks
 * @property {string} status
 * @property {boolean} alreadyProcessed
 */

/**
 * A reserved or incomplete approval. When no issue key is present, this is
 * the authoritative source of create retry and reconciliation state.
 *
 * @typedef {object} PendingApprovalOperation
 * @property {string} clusterId
 * @property {string} status
 * @property {string} [issueKey]
 * @property {number} leaseExpiresAt
 * @property {string} [originalAssigneeAccountId]
 * @property {PendingCreationOutcome} creation
 * @property {string} note
 */

/**
 * A stage-specific approval failure.
 *
 * @typedef {object} ApprovalFailure
 * @property {string} [clusterId]
 * @property {string} stage
 * @property {string} code
 * @property {string} message
 * @property {string} [customerIssueKey]
 */

/**
 * A changed field in an approval intent conflict.
 *
 * @typedef {object} ApprovalChangedField
 * @property {string} field
 * @property {unknown} savedValue
 * @property {unknown} submittedValue
 */

/**
 * A saved-intent conflict. The existing manager-approved intent remains
 * authoritative and is never silently replaced by a retry.
 *
 * @typedef {object} ApprovalIntentConflict
 * @property {string} clusterId
 * @property {string} code
 * @property {string} message
 * @property {object} existingIntent
 * @property {object} submittedIntent
 * @property {ApprovalChangedField[]} changedFields
 * @property {string|null} existingIssueKey
 * @property {string} existingStatus
 */

/**
 * Minimal acknowledgement returned when saved approval details are not
 * visible to the requesting manager. This intentionally contains no Jira
 * issue, assignment, customer issue, creation, or saved-intent details.
 *
 * @typedef {object} ApprovalRedactedResult
 * @property {string} clusterId
 * @property {"completed"} status
 * @property {true} alreadyProcessed
 * @property {true} redacted
 */

/**
 * Stable response returned by approveRecommendations.
 *
 * @typedef {object} ApprovalResponse
 * @property {Array<ApprovalOperationResult|ApprovalRedactedResult>} created
 * @property {ApprovalFailure[]} failures
 * @property {PendingApprovalOperation[]} pending
 * @property {ApprovalIntentConflict[]} conflicts
 */

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function requireString(value, fieldName) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(fieldName + " must be a non-empty string.");
  }

  return value.trim();
}

function requireProjectKeys(value, fieldName) {
  if (!Array.isArray(value) || value.length === 0) {
    throw new TypeError(fieldName + " must contain at least one project key.");
  }

  const keys = value.map((item, index) =>
    requireString(item, fieldName + "[" + index + "]")
  );

  if (new Set(keys).size !== keys.length) {
    throw new TypeError(fieldName + " must not contain duplicate project keys.");
  }

  return keys;
}

/**
 * Validate and copy a dashboard request before making Jira API calls.
 *
 * @param {unknown} value
 * @returns {DashboardRequest}
 */
export function validateDashboardRequest(value) {
  if (!isPlainObject(value)) {
    throw new TypeError("Dashboard request must be an object.");
  }

  const customerProjectKeys = requireProjectKeys(
    value.customerProjectKeys,
    "customerProjectKeys"
  );
  const engineeringProjectKeys = requireProjectKeys(
    value.engineeringProjectKeys,
    "engineeringProjectKeys"
  );
  const targetProjectKey = requireString(
    value.targetProjectKey,
    "targetProjectKey"
  );

  if (customerProjectKeys.some((key) => engineeringProjectKeys.includes(key))) {
    throw new TypeError("Customer and engineering project selections must not overlap.");
  }

  if (customerProjectKeys.length + engineeringProjectKeys.length > MAX_PROJECTS_PER_RUN) {
    throw new TypeError(
      "The combined project selection must contain no more than " +
      MAX_PROJECTS_PER_RUN +
      " projects."
    );
  }

  if (!engineeringProjectKeys.includes(targetProjectKey)) {
    throw new TypeError(
      "targetProjectKey must be one of engineeringProjectKeys."
    );
  }

  if (
    !Number.isInteger(value.lookbackDays) ||
    value.lookbackDays < 1 ||
    value.lookbackDays > MAX_LOOKBACK_DAYS
  ) {
    throw new TypeError(
      "lookbackDays must be an integer between 1 and " +
      MAX_LOOKBACK_DAYS +
      "."
    );
  }

  return {
    customerProjectKeys,
    engineeringProjectKeys,
    targetProjectKey,
    lookbackDays: value.lookbackDays
  };
}

/**
 * Validate a manager approval request before loading its stored snapshot.
 *
 * @param {unknown} value
 * @returns {ApprovalRequest}
 */
export function validateApprovalRequest(value) {
  if (!isPlainObject(value)) {
    throw new TypeError("Approval request must be an object.");
  }

  const analysisId = requireString(value.analysisId, "analysisId");
  const targetProjectKey = requireString(
    value.targetProjectKey,
    "targetProjectKey"
  );
  const issueTypeId = requireString(value.issueTypeId, "issueTypeId");
  const linkTypeName = requireString(value.linkTypeName, "linkTypeName");

  if (!Array.isArray(value.approvedClusters) || value.approvedClusters.length === 0) {
    throw new TypeError("approvedClusters must contain at least one cluster.");
  }

  const seenClusterIds = new Set();
  const approvedClusters = value.approvedClusters.map((cluster, index) => {
    if (!isPlainObject(cluster)) {
      throw new TypeError("approvedClusters[" + index + "] must be an object.");
    }

    const clusterId = requireString(
      cluster.clusterId,
      "approvedClusters[" + index + "].clusterId"
    );
    const assigneeAccountId = requireString(
      cluster.assigneeAccountId,
      "approvedClusters[" + index + "].assigneeAccountId"
    );
    const summary = requireString(
      cluster.summary,
      "approvedClusters[" + index + "].summary"
    );

    if (seenClusterIds.has(clusterId)) {
      throw new TypeError("approvedClusters must not contain duplicate cluster IDs.");
    }

    seenClusterIds.add(clusterId);

    return { clusterId, assigneeAccountId, summary };
  });

  return {
    analysisId,
    targetProjectKey,
    issueTypeId,
    linkTypeName,
    approvedClusters
  };
}
