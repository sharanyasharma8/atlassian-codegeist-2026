import assert from "node:assert/strict";
import test from "node:test";

import {
  COVERAGE_STATUS,
  DEFAULT_LOOKBACK_DAYS,
  MAX_LOOKBACK_DAYS,
  MAX_PROJECTS_PER_RUN,
  validateApprovalRequest,
  validateDashboardRequest
} from "../src/shared/contracts.mjs";

const dashboardRequest = () => ({
  customerProjectKeys: ["SUP"],
  engineeringProjectKeys: ["ENG", "CORE"],
  targetProjectKey: "ENG",
  lookbackDays: DEFAULT_LOOKBACK_DAYS
});

const approvalRequest = () => ({
  analysisId: "analysis-123",
  targetProjectKey: "ENG",
  issueTypeId: "10001",
  linkTypeName: "relates to",
  approvedClusters: [
    {
      clusterId: "cluster-1",
      assigneeAccountId: "account-1",
      summary: "Investigate recurring export failures"
    }
  ]
});

test("coverage states are stable and include incomplete retrieval", () => {
  assert.deepEqual(COVERAGE_STATUS, {
    CONFIRMED: "confirmed",
    POSSIBLE: "possible",
    UNCOVERED: "uncovered",
    INSUFFICIENT_EVIDENCE: "insufficient_evidence",
    INCOMPLETE: "incomplete"
  });
});

test("dashboard request accepts valid project scope and lookback", () => {
  assert.deepEqual(validateDashboardRequest(dashboardRequest()), dashboardRequest());
  assert.equal(MAX_LOOKBACK_DAYS, 365);
});

test("dashboard request rejects missing projects and duplicate project keys", () => {
  assert.throws(
    () => validateDashboardRequest({
      ...dashboardRequest(),
      customerProjectKeys: []
    }),
    /at least one project key/
  );

  assert.throws(
    () => validateDashboardRequest({
      ...dashboardRequest(),
      engineeringProjectKeys: ["ENG", "ENG"]
    }),
    /duplicate project keys/
  );
});

test("dashboard request rejects overlapping project roles and selections above the run cap", () => {
  assert.equal(MAX_PROJECTS_PER_RUN, 4);

  assert.throws(
    () => validateDashboardRequest({
      ...dashboardRequest(),
      customerProjectKeys: ["SUP", "ENG"]
    }),
    /must not overlap/
  );

  assert.throws(
    () => validateDashboardRequest({
      ...dashboardRequest(),
      customerProjectKeys: ["SUP", "CS"],
      engineeringProjectKeys: ["ENG", "CORE", "PLATFORM"]
    }),
    /no more than 4 projects/
  );
});

test("dashboard request requires target project to be in engineering scope", () => {
  assert.throws(
    () => validateDashboardRequest({
      ...dashboardRequest(),
      targetProjectKey: "OTHER"
    }),
    /one of engineeringProjectKeys/
  );
});

test("dashboard request rejects invalid lookback values", () => {
  for (const lookbackDays of [0, -1, 1.5, 366, "90", null]) {
    assert.throws(
      () => validateDashboardRequest({
        ...dashboardRequest(),
        lookbackDays
      }),
      /lookbackDays must be an integer/
    );
  }
});

test("approval request accepts one explicit manager decision", () => {
  assert.deepEqual(validateApprovalRequest(approvalRequest()), approvalRequest());
});

test("approval request rejects duplicate clusters", () => {
  const request = approvalRequest();
  request.approvedClusters.push({ ...request.approvedClusters[0] });

  assert.throws(
    () => validateApprovalRequest(request),
    /duplicate cluster IDs/
  );
});

test("approval request requires an assignee and a non-empty summary", () => {
  const missingAssignee = approvalRequest();
  missingAssignee.approvedClusters[0].assigneeAccountId = "";

  assert.throws(
    () => validateApprovalRequest(missingAssignee),
    /assigneeAccountId/
  );

  const missingSummary = approvalRequest();
  missingSummary.approvedClusters[0].summary = " ";

  assert.throws(
    () => validateApprovalRequest(missingSummary),
    /summary/
  );
});
