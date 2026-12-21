import assert from "node:assert/strict";
import test from "node:test";

import {
  creationBadgeAppearance,
  deriveApprovalResultView,
  REDACTED_APPROVAL_LABEL,
  REDACTED_APPROVAL_MESSAGE,
  getIntentConflictFields,
  getReconciliationPresentation
} from "./approval-results.mjs";

const NOW = Date.parse("2026-12-20T12:00:00.000Z");

function operation(overrides = {}) {
  return {
    clusterId: "cluster-1",
    issueKey: "ENG-99",
    issueUrl: "https://example.atlassian.net/browse/ENG-99",
    assigneeAccountId: "dev-1",
    creation: {
      status: "succeeded",
      issueKey: "ENG-99",
      reused: false,
      idempotencyMarker: "efo-cluster-1"
    },
    assignment: {
      issueKey: "ENG-99",
      assigneeAccountId: "dev-1",
      success: true
    },
    links: { status: "succeeded", results: [{ customerIssueKey: "SUP-1", success: true }] },
    linkedCustomerIssueKeys: ["SUP-1"],
    failedCustomerIssueLinks: [],
    status: "completed",
    alreadyProcessed: false,
    ...overrides
  };
}

function response(overrides = {}) {
  return {
    created: [],
    failures: [],
    pending: [],
    conflicts: [],
    ...overrides
  };
}

test("a newly created issue is labelled as created, not reused", () => {
  const view = deriveApprovalResultView(response({ created: [operation()] }), NOW);

  assert.equal(view.operations[0].creation, "created");
  assert.equal(view.operations[0].state, "completed");
  assert.equal(view.canRetry, false);
});

test("an issue found through the idempotency marker is labelled as reused", () => {
  const view = deriveApprovalResultView(response({
    created: [operation({
      creation: {
        status: "succeeded",
        issueKey: "ENG-88",
        reused: true,
        recoveredFromMarker: true,
        idempotencyMarker: "efo-cluster-1"
      },
      issueKey: "ENG-88"
    })]
  }), NOW);

  assert.equal(view.operations[0].creation, "reused");
  assert.notEqual(view.operations[0].creation, "created");
});

test("a completed operation returned on a later approval is marked already processed", () => {
  const view = deriveApprovalResultView(response({
    created: [operation({ alreadyProcessed: true })]
  }), NOW);

  assert.equal(view.operations[0].state, "already_processed");
  assert.equal(view.operations[0].alreadyProcessed, true);
  assert.equal(view.canRetry, false);
});

test("a redacted already-processed replay keeps only generic approval status", () => {
  const view = deriveApprovalResultView(response({
    created: [{
      clusterId: "cluster-1",
      status: "completed",
      alreadyProcessed: true,
      redacted: true,
      issueKey: "ENG-SECRET",
      issueUrl: "https://example.atlassian.net/browse/ENG-SECRET",
      assigneeAccountId: "hidden-account",
      creation: { status: "succeeded", issueKey: "ENG-SECRET" },
      assignment: { issueKey: "ENG-SECRET", assigneeAccountId: "hidden-account", success: true },
      links: { status: "succeeded", results: [{ customerIssueKey: "SUP-SECRET", success: true }] },
      linkedCustomerIssueKeys: ["SUP-SECRET"],
      failedCustomerIssueLinks: [{ customerIssueKey: "SUP-SECRET", message: "hidden link detail" }]
    }],
    failures: [{
      clusterId: "cluster-1",
      stage: "link",
      customerIssueKey: "SUP-SECRET",
      message: "hidden failure detail"
    }],
    pending: [{
      clusterId: "cluster-1",
      status: "completed",
      issueKey: "ENG-SECRET"
    }],
    conflicts: [{
      clusterId: "cluster-1",
      existingIssueKey: "ENG-SECRET",
      existingIntent: { summary: "hidden saved summary" }
    }]
  }), NOW);

  assert.equal(view.operations.length, 1);
  assert.equal(view.operations[0].redacted, true);
  assert.equal(view.operations[0].state, "existing_approval");
  assert.equal(view.operations[0].alreadyProcessed, false);
  assert.equal(view.operations[0].creation, "unknown");
  assert.equal(view.operations[0].pending, null);
  assert.deepEqual(view.operations[0].item, {
    clusterId: "cluster-1",
    redacted: true
  });
  assert.deepEqual(view.operations[0].failures, []);
  assert.deepEqual(view.operations[0].linkFailures, []);
  assert.deepEqual(view.failures, []);
  assert.deepEqual(view.pending, []);
  assert.deepEqual(view.pendingWithoutIssue, []);
  assert.deepEqual(view.conflicts, []);
  assert.equal(view.malformedCreatedResults, 0);
  assert.equal(view.canRetry, false);
  assert.doesNotMatch(JSON.stringify(view), /ENG-SECRET|SUP-SECRET|hidden-account|hidden saved summary|hidden failure detail/u);
});

test("an already-processed result with an omitted issue key is treated as redacted", () => {
  const view = deriveApprovalResultView(response({
    created: [{
      clusterId: "cluster-1",
      status: "completed",
      alreadyProcessed: true,
      issueUrl: "https://example.atlassian.net/browse/ENG-SECRET",
      assignment: { success: true, assigneeAccountId: "hidden-account" }
    }]
  }), NOW);

  assert.equal(view.operations.length, 1);
  assert.equal(view.operations[0].redacted, true);
  assert.deepEqual(view.operations[0].item, {
    clusterId: "cluster-1",
    redacted: true
  });
  assert.doesNotMatch(JSON.stringify(view), /ENG-SECRET|hidden-account/u);
  assert.equal(view.canRetry, false);
});

test("a keyless cross-manager redaction is a neutral existing approval, not a completion", () => {
  const view = deriveApprovalResultView(response({
    created: [{
      clusterId: "cluster-keyless",
      status: "completed",
      alreadyProcessed: true,
      redacted: true
    }]
  }), NOW);

  assert.equal(REDACTED_APPROVAL_LABEL, "Existing approval");
  assert.equal(
    REDACTED_APPROVAL_MESSAGE,
    "The approval status and Jira details are unavailable in the current Jira user context."
  );
  assert.equal(view.operations.length, 1);
  assert.equal(view.operations[0].redacted, true);
  assert.equal(view.operations[0].state, "existing_approval");
  assert.equal(view.operations[0].completed, false);
  assert.equal(view.operations[0].alreadyProcessed, false);
  assert.deepEqual(view.operations[0].item, {
    clusterId: "cluster-keyless",
    redacted: true
  });
  assert.deepEqual(view.pending, []);
  assert.deepEqual(view.failures, []);
  assert.deepEqual(view.conflicts, []);
  assert.equal(view.canRetry, false);
});

test("every created result for a redacted cluster is sanitized to one acknowledgement", () => {
  const redacted = {
    clusterId: "cluster-redacted",
    status: "completed",
    alreadyProcessed: true,
    redacted: true
  };
  const ordinaryCreated = operation({
    clusterId: "cluster-redacted",
    issueKey: "ENG-SECRET",
    issueUrl: "https://example.atlassian.net/browse/ENG-SECRET",
    assigneeAccountId: "account-secret",
    creation: {
      status: "succeeded",
      issueKey: "ENG-SECRET",
      reused: false
    },
    assignment: {
      issueKey: "ENG-SECRET",
      assigneeAccountId: "account-secret",
      success: true
    },
    links: {
      status: "succeeded",
      results: [{ customerIssueKey: "SUP-SECRET", success: true }]
    },
    linkedCustomerIssueKeys: ["SUP-SECRET"],
    failedCustomerIssueLinks: [{
      customerIssueKey: "SUP-SECRET",
      message: "hidden link failure"
    }]
  });

  for (const created of [
    [redacted, ordinaryCreated],
    [ordinaryCreated, redacted]
  ]) {
    const view = deriveApprovalResultView(response({ created }), NOW);

    assert.equal(view.operations.length, 1);
    assert.equal(view.operations[0].redacted, true);
    assert.equal(view.operations[0].state, "existing_approval");
    assert.equal(view.operations[0].alreadyProcessed, false);
    assert.deepEqual(view.operations[0].item, {
      clusterId: "cluster-redacted",
      redacted: true
    });
    assert.equal(view.malformedCreatedResults, 0);
    assert.equal(view.canRetry, false);
    assert.doesNotMatch(
      JSON.stringify(view),
      /ENG-SECRET|SUP-SECRET|account-secret|hidden link failure/u
    );
  }
});

test("a redacted pending replay suppresses saved created and authorization details", () => {
  const view = deriveApprovalResultView(response({
    created: [operation({
      clusterId: "cluster-redacted",
      issueKey: "ENG-SECRET",
      issueUrl: "https://example.atlassian.net/browse/ENG-SECRET",
      assigneeAccountId: "account-secret",
      assignment: {
        issueKey: "ENG-SECRET",
        assigneeAccountId: "account-secret",
        success: true
      },
      linkedCustomerIssueKeys: ["SUP-SECRET"]
    })],
    pending: [{
      clusterId: "cluster-redacted",
      status: "already_processed",
      redacted: true,
      creation: {
        status: "completed",
        outcomeUnknown: false,
        reconciliationRequired: false,
        code: null,
        message: null
      },
      note: "This approval was already processed, but its result is not available in your current Jira user context."
    }],
    failures: [{
      clusterId: "cluster-redacted",
      stage: "authorization",
      code: "approval_result_redacted",
      message: "This approval was already processed, but its result is not available in your current Jira user context."
    }],
    conflicts: [{
      clusterId: "cluster-redacted",
      existingIssueKey: "ENG-SECRET",
      existingIntent: { summary: "hidden saved summary" }
    }]
  }), NOW);

  assert.equal(view.operations.length, 1);
  assert.equal(view.operations[0].redacted, true);
  assert.equal(view.operations[0].state, "existing_approval");
  assert.deepEqual(view.operations[0].item, {
    clusterId: "cluster-redacted",
    redacted: true
  });
  assert.deepEqual(view.pending, []);
  assert.deepEqual(view.pendingWithoutIssue, []);
  assert.deepEqual(view.failures, []);
  assert.deepEqual(view.conflicts, []);
  assert.equal(view.canRetry, false);
  assert.doesNotMatch(
    JSON.stringify(view),
    /ENG-SECRET|SUP-SECRET|account-secret|hidden saved summary|approval_result_redacted/u
  );
});

test("an active pending operation is shown as processing and blocks retry", () => {
  const view = deriveApprovalResultView(response({
    pending: [{
      clusterId: "cluster-1",
      status: "creating",
      issueKey: undefined,
      leaseExpiresAt: NOW + 60_000,
      originalAssigneeAccountId: "dev-1",
      note: "This approval is reserved or needs recovery. A retry will resume the saved manager-approved operation."
    }]
  }), NOW);

  assert.equal(view.activePending.length, 1);
  assert.equal(view.pendingWithoutIssue.length, 1);
  assert.equal(view.canRetry, false);
});

test("a partial issue result joins its pending entry and keeps assignment and link failures separate", () => {
  const view = deriveApprovalResultView(response({
    created: [operation({
      assignment: {
        issueKey: "ENG-99",
        assigneeAccountId: "dev-1",
        success: false,
        code: "jira_assignment_failed",
        message: "Assignment permission missing"
      },
      links: {
        status: "partial",
        results: [
          { customerIssueKey: "SUP-1", success: true },
          { customerIssueKey: "SUP-2", success: false, code: "jira_link_failed", message: "Link permission missing" }
        ]
      },
      linkedCustomerIssueKeys: ["SUP-1"],
      failedCustomerIssueLinks: [
        { customerIssueKey: "SUP-2", success: false, code: "jira_link_failed", message: "Link permission missing" }
      ],
      status: "partial"
    })],
    failures: [
      { clusterId: "cluster-1", stage: "assign", code: "jira_assignment_failed", message: "Assignment permission missing" },
      { clusterId: "cluster-1", stage: "link", code: "jira_link_failed", message: "Link permission missing", customerIssueKey: "SUP-2" }
    ],
    pending: [{
      clusterId: "cluster-1",
      status: "partial",
      issueKey: "ENG-99",
      leaseExpiresAt: NOW - 1,
      originalAssigneeAccountId: "dev-1",
      note: "This approval is reserved or needs recovery."
    }]
  }), NOW);

  assert.equal(view.operations.length, 1);
  assert.equal(view.pendingWithoutIssue.length, 0);
  assert.equal(view.operations[0].pending.status, "partial");
  assert.equal(view.operations[0].item.issueKey, "ENG-99");
  assert.equal(view.operations[0].creation, "created");
  assert.equal(view.operations[0].failures.length, 2);
  assert.equal(view.operations[0].failures[0].stage, "assign");
  assert.equal(view.operations[0].failures[1].stage, "link");
  assert.equal(view.operations[0].linkFailures[0].customerIssueKey, "SUP-2");
  assert.equal(view.canRetry, true);
});

test("a pending operation with an issue key still renders as one processing operation", () => {
  const view = deriveApprovalResultView(response({
    created: [operation({ status: "assigning" })],
    pending: [{
      clusterId: "cluster-1",
      status: "assigning",
      issueKey: "ENG-99",
      leaseExpiresAt: NOW + 60_000,
      originalAssigneeAccountId: "dev-1",
      note: "This approval is reserved or needs recovery."
    }]
  }), NOW);

  assert.equal(view.operations.length, 1);
  assert.equal(view.operations[0].state, "processing");
  assert.equal(view.pendingWithoutIssue.length, 0);
  assert.equal(view.canRetry, false);
});

test("an unconfirmed issue creation failure does not offer an ordinary retry", () => {
  const view = deriveApprovalResultView(response({
    failures: [{
      clusterId: "cluster-1",
      stage: "create",
      code: "jira_create_failed",
      message: "The create response was lost."
    }]
  }), NOW);

  assert.equal(view.canRetry, false);
});

test("a definitive create failure with an explicitly known outcome can be retried", () => {
  const view = deriveApprovalResultView(response({
    failures: [{
      clusterId: "cluster-1",
      stage: "create",
      code: "jira_validation_rejected",
      message: "Jira definitively rejected the create request."
    }],
    pending: [{
      clusterId: "cluster-1",
      status: "partial",
      issueKey: undefined,
      leaseExpiresAt: NOW - 1,
      creation: {
        status: "failed",
        outcomeUnknown: false,
        reconciliationRequired: false,
        code: "jira_validation_rejected",
        message: "Jira definitively rejected the create request."
      }
    }]
  }), NOW);

  assert.equal(view.retryableCreatePending.length, 1);
  assert.equal(view.retryableCreatePending[0].creation.outcomeUnknown, false);
  assert.equal(view.retryableCreatePending[0].creation.reconciliationRequired, false);
  assert.equal(view.canRetry, true);
});

test("a create-stage failure without explicit outcome details does not offer retry", () => {
  const view = deriveApprovalResultView(response({
    failures: [{
      clusterId: "cluster-1",
      stage: "create",
      code: "jira_create_failed",
      message: "The resolver did not provide persisted creation details."
    }],
    pending: [{
      clusterId: "cluster-1",
      status: "partial",
      issueKey: undefined,
      leaseExpiresAt: NOW - 1
    }]
  }), NOW);

  assert.equal(view.retryableCreatePending.length, 0);
  assert.equal(view.canRetry, false);
});

test("duplicate-marker reconciliation state from the resolver never offers ordinary retry", () => {
  const view = deriveApprovalResultView(response({
    failures: [{
      clusterId: "cluster-1",
      stage: "reconcile",
      code: "jira_duplicate_marker",
      message: "Multiple issues already carry this marker. Manual reconciliation is required."
    }],
    pending: [{
      clusterId: "cluster-1",
      status: "needs_reconciliation",
      issueKey: undefined,
      leaseExpiresAt: NOW - 1,
      creation: {
        status: "needs_reconciliation",
        outcomeUnknown: false,
        reconciliationRequired: true,
        code: "jira_duplicate_marker",
        message: "Multiple issues already carry this marker. Manual reconciliation is required."
      }
    }]
  }), NOW);

  assert.equal(view.retryableCreatePending.length, 0);
  assert.equal(view.reconciliationRequired.length, 1);
  assert.equal(view.reconciliationRequired[0].code, "jira_duplicate_marker");
  assert.equal(view.reconciliationRequired[0].outcomeUnknown, false);
  assert.equal(view.reconciliationRequired[0].reconciliationRequired, true);
  assert.equal(view.canRetry, false);
});

test("duplicate-marker code remains blocked if an older response omits its reconciliation flag", () => {
  const view = deriveApprovalResultView(response({
    failures: [{
      clusterId: "cluster-1",
      stage: "create",
      code: "jira_duplicate_marker",
      message: "Multiple issues already carry this marker."
    }],
    pending: [{
      clusterId: "cluster-1",
      status: "partial",
      issueKey: undefined,
      leaseExpiresAt: NOW - 1,
      creation: {
        status: "failed",
        outcomeUnknown: false,
        reconciliationRequired: false,
        code: "jira_duplicate_marker"
      }
    }]
  }), NOW);

  assert.equal(view.retryableCreatePending.length, 0);
  assert.equal(view.canRetry, false);
});

test("a recovery-stage failure does not offer an ordinary retry", () => {
  const view = deriveApprovalResultView(response({
    created: [operation({ status: "partial" })],
    failures: [{
      clusterId: "cluster-1",
      stage: "recovery",
      code: "approval_recovery_failed",
      message: "The reservation could not be updated."
    }]
  }), NOW);

  assert.equal(view.canRetry, false);
});

test("an intent conflict displays saved and submitted owner and summary and blocks retry", () => {
  const view = deriveApprovalResultView(response({
    created: [operation({ status: "completed", alreadyProcessed: true })],
    conflicts: [{
      clusterId: "cluster-1",
      code: "approval_intent_conflict",
      message: "The existing approval intent remains authoritative; the newly submitted selection was not applied.",
      existingIntent: {
        summary: "Investigate export timeouts",
        assigneeAccountId: "dev-1"
      },
      submittedIntent: {
        summary: "Investigate billing failures",
        assigneeAccountId: "dev-2"
      },
      existingIssueKey: "ENG-99",
      existingStatus: "completed"
    }],
    failures: [{
      clusterId: "cluster-1",
      stage: "intent",
      code: "approval_intent_conflict",
      message: "The existing approval intent remains authoritative; the newly submitted selection was not applied.",
      existingIntent: {
        summary: "Investigate export timeouts",
        assigneeAccountId: "dev-1"
      },
      submittedIntent: {
        summary: "Investigate billing failures",
        assigneeAccountId: "dev-2"
      }
    }]
  }), NOW);

  assert.equal(view.conflicts.length, 1);
  assert.equal(view.conflicts[0].existingIntent.assigneeAccountId, "dev-1");
  assert.equal(view.conflicts[0].submittedIntent.assigneeAccountId, "dev-2");
  assert.equal(view.conflicts[0].existingIntent.summary, "Investigate export timeouts");
  assert.equal(view.conflicts[0].submittedIntent.summary, "Investigate billing failures");
  assert.equal(view.canRetry, false);
});

test("duplicate markers and empty marker searches show different reconciliation guidance", () => {
  const duplicate = getReconciliationPresentation({ code: "jira_duplicate_marker" });
  const emptySearch = getReconciliationPresentation({ code: "jira_marker_not_visible" });

  assert.equal(duplicate.title, "Duplicate marker requires manual inspection");
  assert.match(duplicate.guidance, /Multiple Jira issues were found/u);
  assert.match(duplicate.guidance, /Inspect the matching issues manually/u);
  assert.equal(emptySearch.title, "Marker search is inconclusive");
  assert.match(emptySearch.guidance, /empty result is inconclusive/u);
  assert.notEqual(duplicate.guidance, emptySearch.guidance);
});

test("needs_reconciliation pending state plus reconcile failure is distinct and blocks ordinary retry", () => {
  const view = deriveApprovalResultView(response({
    failures: [{
      clusterId: "cluster-1",
      stage: "reconcile",
      code: "jira_marker_not_visible",
      message: "No issue with the marker is visible yet. Jira search is eventually consistent; no new issue was created."
    }],
    pending: [{
      clusterId: "cluster-1",
      status: "needs_reconciliation",
      issueKey: undefined,
      leaseExpiresAt: NOW - 1,
      originalAssigneeAccountId: "dev-1",
      creation: {
        status: "needs_reconciliation",
        outcomeUnknown: true,
        reconciliationRequired: false,
        code: "jira_marker_not_visible",
        message: "No issue with the marker is visible yet. Jira search is eventually consistent."
      },
      note: "This approval is reserved or needs recovery. A retry will resume the saved manager-approved operation."
    }]
  }), NOW);

  assert.equal(view.reconciliationRequired.length, 1);
  assert.equal(view.reconciliationRequired[0].status, "needs_reconciliation");
  assert.equal(view.reconciliationRequired[0].code, "jira_marker_not_visible");
  assert.equal(view.reconciliationRequired[0].outcomeUnknown, true);
  assert.equal(view.reconciliationRequired[0].reconciliationRequired, false);
  assert.equal(view.pendingWithoutIssue.length, 1);
  assert.equal(view.canRetry, false);
});

test("pending creation state alone marks an ambiguous create as reconciliation-required", () => {
  const view = deriveApprovalResultView(response({
    pending: [{
      clusterId: "cluster-1",
      status: "partial",
      issueKey: undefined,
      leaseExpiresAt: NOW - 1,
      creation: {
        status: "needs_reconciliation",
        outcomeUnknown: true,
        reconciliationRequired: false,
        code: "jira_network_error",
        message: "The create response was lost."
      }
    }]
  }), NOW);

  assert.equal(view.reconciliationRequired.length, 1);
  assert.equal(view.reconciliationRequired[0].code, "jira_network_error");
  assert.equal(view.reconciliationRequired[0].outcomeUnknown, true);
  assert.equal(view.canRetry, false);
});

test("needs_reconciliation creation result is classified even if no pending detail is returned", () => {
  const view = deriveApprovalResultView(response({
    created: [operation({
      status: "needs_reconciliation",
      creation: {
        status: "needs_reconciliation",
        outcomeUnknown: true,
        code: "jira_marker_not_visible",
        message: "The marker search is inconclusive."
      }
    })]
  }), NOW);

  assert.equal(view.operations[0].state, "reconciliation_required");
  assert.equal(view.operations[0].creation, "reconciliation_required");
  assert.equal(view.reconciliationRequired.length, 1);
  assert.equal(view.canRetry, false);
});

test("creation outcome badge is warning for reconciliation, success only for created or reused issues", async () => {
  const { creationBadgeAppearance } = await import("./approval-results.mjs");
  assert.equal(creationBadgeAppearance("created"), "success");
  assert.equal(creationBadgeAppearance("reused"), "success");
  assert.equal(creationBadgeAppearance("reconciliation_required"), "warning");
  assert.equal(creationBadgeAppearance("unknown"), "neutral");
});

test("changedFields returns all saved and submitted intent values with labels", () => {
  const fields = getIntentConflictFields({
    changedFields: [
      { field: "assigneeAccountId", savedValue: "dev-1", submittedValue: "dev-2" },
      { field: "summary", savedValue: "Saved summary", submittedValue: "Submitted summary" },
      { field: "issueTypeId", savedValue: "10001", submittedValue: "10002" },
      { field: "linkTypeName", savedValue: "relates to", submittedValue: "blocks" },
      { field: "projectKey", savedValue: "ENG", submittedValue: "ENG2" },
      { field: "customerIssueKeys", savedValue: ["SUP-1", "SUP-2"], submittedValue: ["SUP-3"] }
    ],
    existingIntent: {
      projectKey: "ENG",
      assigneeAccountId: "dev-1",
      summary: "Saved summary",
      issueTypeId: "10001",
      linkTypeName: "relates to",
      customerIssueKeys: ["SUP-1", "SUP-2"]
    },
    submittedIntent: {
      projectKey: "ENG2",
      assigneeAccountId: "dev-2",
      summary: "Submitted summary",
      issueTypeId: "10002",
      linkTypeName: "blocks",
      customerIssueKeys: ["SUP-3"]
    }
  });

  assert.deepEqual(fields, [
    { key: "assigneeAccountId", label: "Owner", existingValue: "dev-1", submittedValue: "dev-2" },
    { key: "summary", label: "Summary", existingValue: "Saved summary", submittedValue: "Submitted summary" },
    { key: "issueTypeId", label: "Issue type ID", existingValue: "10001", submittedValue: "10002" },
    { key: "linkTypeName", label: "Link type", existingValue: "relates to", submittedValue: "blocks" },
    { key: "projectKey", label: "Engineering project", existingValue: "ENG", submittedValue: "ENG2" },
    { key: "customerIssueKeys", label: "Customer issues", existingValue: ["SUP-1", "SUP-2"], submittedValue: ["SUP-3"] }
  ]);
});

test("unknown fields in a conflict changedFields list are ignored instead of guessed", () => {
  const fields = getIntentConflictFields({
    changedFields: ["assigneeAccountId", "unreviewedField"],
    existingIntent: { assigneeAccountId: "dev-1" },
    submittedIntent: { assigneeAccountId: "dev-2" }
  });

  assert.deepEqual(fields.map((field) => field.key), ["assigneeAccountId"]);
});


test("created-only reconciliation results preserve both persisted outcome flags", () => {
  const view = deriveApprovalResultView(response({
    created: [operation({
      status: "needs_reconciliation",
      creation: {
        status: "needs_reconciliation",
        outcomeUnknown: false,
        reconciliationRequired: true,
        code: "jira_duplicate_marker",
        message: "More than one Jira issue carries this marker."
      }
    })]
  }), NOW);

  assert.equal(view.reconciliationRequired.length, 1);
  assert.equal(view.reconciliationRequired[0].outcomeUnknown, false);
  assert.equal(view.reconciliationRequired[0].reconciliationRequired, true);
  assert.equal(view.reconciliationRequired[0].code, "jira_duplicate_marker");
  assert.equal(view.canRetry, false);
});

test("persisted creation guidance is not overwritten by a later reconcile-stage failure", () => {
  const view = deriveApprovalResultView(response({
    failures: [{
      clusterId: "cluster-1",
      stage: "reconcile",
      code: "jira_marker_not_visible",
      message: "A later marker lookup returned no visible result."
    }],
    pending: [{
      clusterId: "cluster-1",
      status: "needs_reconciliation",
      issueKey: undefined,
      leaseExpiresAt: NOW - 1,
      creation: {
        status: "needs_reconciliation",
        outcomeUnknown: false,
        reconciliationRequired: true,
        code: "jira_duplicate_marker",
        message: "The saved creation state contains multiple matching Jira issues."
      }
    }]
  }), NOW);

  const [reconciliation] = view.reconciliationRequired;
  assert.equal(reconciliation.code, "jira_duplicate_marker");
  assert.equal(reconciliation.message, "The saved creation state contains multiple matching Jira issues.");
  assert.equal(reconciliation.outcomeUnknown, false);
  assert.equal(reconciliation.reconciliationRequired, true);
  assert.equal(
    getReconciliationPresentation(reconciliation).title,
    "Duplicate marker requires manual inspection"
  );
  assert.equal(view.canRetry, false);
});
