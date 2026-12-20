import assert from "node:assert/strict";
import test from "node:test";

import { deriveApprovalResultView } from "./approval-results.mjs";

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

test("a newly created issue is labelled as created, not reused", () => {
  const view = deriveApprovalResultView({
    created: [operation()],
    failures: [],
    pending: []
  }, NOW);

  assert.equal(view.operations[0].creation, "created");
  assert.equal(view.operations[0].state, "completed");
  assert.equal(view.canRetry, false);
});

test("an issue found through the idempotency marker is labelled as reused", () => {
  const view = deriveApprovalResultView({
    created: [operation({
      creation: {
        status: "succeeded",
        issueKey: "ENG-88",
        reused: true,
        idempotencyMarker: "efo-cluster-1"
      },
      issueKey: "ENG-88"
    })],
    failures: [],
    pending: []
  }, NOW);

  assert.equal(view.operations[0].creation, "reused");
});

test("a completed operation returned on a later approval is marked already processed", () => {
  const view = deriveApprovalResultView({
    created: [operation({ alreadyProcessed: true })],
    failures: [],
    pending: []
  }, NOW);

  assert.equal(view.operations[0].state, "already_processed");
  assert.equal(view.operations[0].alreadyProcessed, true);
  assert.equal(view.canRetry, false);
});

test("an active pending operation is shown as processing and blocks retry", () => {
  const view = deriveApprovalResultView({
    created: [],
    failures: [],
    pending: [{
      clusterId: "cluster-1",
      status: "creating",
      issueKey: undefined,
      leaseExpiresAt: NOW + 60_000,
      originalAssigneeAccountId: "dev-1",
      note: "This approval is reserved or needs recovery."
    }]
  }, NOW);

  assert.equal(view.activePending.length, 1);
  assert.equal(view.pendingWithoutIssue.length, 1);
  assert.equal(view.canRetry, false);
});

test("a partial issue result joins its pending entry and keeps assignment and link failures separate", () => {
  const view = deriveApprovalResultView({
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
  }, NOW);

  assert.equal(view.operations.length, 1);
  assert.equal(view.pendingWithoutIssue.length, 0);
  assert.equal(view.operations[0].pending.status, "partial");
  assert.equal(view.operations[0].failures.length, 2);
  assert.equal(view.operations[0].failures[0].stage, "assign");
  assert.equal(view.operations[0].failures[1].stage, "link");
  assert.equal(view.operations[0].linkFailures[0].customerIssueKey, "SUP-2");
  assert.equal(view.canRetry, true);
});

test("a pending operation with an issue key still renders as one processing operation", () => {
  const view = deriveApprovalResultView({
    created: [operation({ status: "assigning" })],
    failures: [],
    pending: [{
      clusterId: "cluster-1",
      status: "assigning",
      issueKey: "ENG-99",
      leaseExpiresAt: NOW + 60_000,
      originalAssigneeAccountId: "dev-1",
      note: "This approval is reserved or needs recovery."
    }]
  }, NOW);

  assert.equal(view.operations.length, 1);
  assert.equal(view.operations[0].state, "processing");
  assert.equal(view.pendingWithoutIssue.length, 0);
  assert.equal(view.canRetry, false);
});

test("an unconfirmed issue creation failure does not offer an ordinary retry", () => {
  const view = deriveApprovalResultView({
    created: [],
    failures: [{
      clusterId: "cluster-1",
      stage: "create",
      code: "jira_create_failed",
      message: "The create response was lost."
    }],
    pending: []
  }, NOW);

  assert.equal(view.canRetry, false);
});

test("a recovery-stage failure does not offer an ordinary retry", () => {
  const view = deriveApprovalResultView({
    created: [operation({ status: "partial" })],
    failures: [{
      clusterId: "cluster-1",
      stage: "recovery",
      code: "approval_recovery_failed",
      message: "The reservation could not be updated."
    }],
    pending: []
  }, NOW);

  assert.equal(view.canRetry, false);
});
