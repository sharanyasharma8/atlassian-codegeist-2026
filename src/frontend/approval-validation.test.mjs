import assert from "node:assert/strict";
import test from "node:test";
import { MAX_APPROVED_CLUSTERS_PER_INVOCATION } from "../shared/contracts.mjs";

import {
  appendApprovalRun,
  getPreviouslySubmittedClusterIds,
  invokeApprovalOnce,
  toggleSingleApprovalSelection,
  updateApprovalRunResult,
  validateApprovalReview
} from "./approval-validation.mjs";

function validReview(overrides = {}) {
  return {
    approvalResult: null,
    analysis: {
      analysisId: "analysis-123",
      scope: { targetProjectKey: "ENG" },
      coverage: { analysisComplete: true }
    },
    engineeringProjectKey: "ENG",
    selectedApprovalClusters: [
      {
        id: "cluster-1",
        title: "Recurring export timeout",
        coverageStatus: "uncovered"
      }
    ],
    creationMetadataLoading: false,
    creationMetadataProjectKey: "ENG",
    creationMetadataError: "",
    creationMetadata: {
      issueTypes: [{ id: "10001", name: "Bug" }],
      linkTypes: [{ id: "10000", name: "relates to" }],
      truncated: false,
      warnings: []
    },
    issueTypeId: "10001",
    linkTypeName: "relates to",
    owners: {},
    recommendationsByCluster: {
      "cluster-1": {
        evidenceStatus: "supported",
        chosenDeveloper: { accountId: "account-123" }
      }
    },
    summaries: {},
    ...overrides
  };
}

test("valid analysis, selected cluster and project metadata pass confirmation validation", () => {
  const error = validateApprovalReview(validReview());

  assert.equal(error, "");
});

test("approval review rejects more than one cluster per invocation", () => {
  assert.equal(MAX_APPROVED_CLUSTERS_PER_INVOCATION, 1);
  const review = validReview({
    selectedApprovalClusters: [
      {
        id: "cluster-1",
        title: "Recurring export timeout",
        coverageStatus: "uncovered"
      },
      {
        id: "cluster-2",
        title: "Recurring billing failure",
        coverageStatus: "uncovered"
      }
    ]
  });

  assert.match(validateApprovalReview(review), /one cluster per invocation/i);
});

test("a later distinct cluster can be approved from the same completed analysis", async () => {
  const priorResult = {
    created: [{ clusterId: "cluster-1", issueKey: "ENG-42", status: "completed" }],
    pending: [],
    failures: [],
    conflicts: []
  };
  const review = validReview({
    approvalResult: priorResult,
    selectedApprovalClusters: [{
      id: "cluster-2",
      title: "Recurring billing failure",
      coverageStatus: "uncovered"
    }],
    recommendationsByCluster: {
      "cluster-2": {
        evidenceStatus: "supported",
        chosenDeveloper: { accountId: "account-123" }
      }
    }
  });

  assert.equal(review.analysis.analysisId, "analysis-123");
  assert.equal(validateApprovalReview(review), "");
  const calls = [];
  const dispatched = await invokeApprovalOnce({
    validate: () => validateApprovalReview(review),
    invoke: async (...args) => {
      calls.push(args);
      return { created: [{ clusterId: "cluster-2", issueKey: "ENG-43" }], pending: [], failures: [], conflicts: [] };
    },
    payload: {
      analysisId: review.analysis.analysisId,
      targetProjectKey: review.engineeringProjectKey,
      approvedClusters: [{ clusterId: "cluster-2", assigneeAccountId: "account-123", summary: "Recurring billing failure" }]
    },
    inFlightRef: { current: false }
  });

  assert.equal(dispatched.status, "success");
  assert.equal(calls.length, 1);
  assert.equal(calls[0][1].analysisId, "analysis-123");
  assert.equal(calls[0][1].approvedClusters[0].clusterId, "cluster-2");
});

test("allocation selection allows only one cluster at a time", () => {
  assert.deepEqual(toggleSingleApprovalSelection([], "cluster-1"), ["cluster-1"]);
  assert.deepEqual(toggleSingleApprovalSelection(["cluster-1"], "cluster-1"), []);
  assert.deepEqual(toggleSingleApprovalSelection(["cluster-1"], "cluster-2"), ["cluster-2"]);
  assert.deepEqual(toggleSingleApprovalSelection(["cluster-1", "cluster-2"], "cluster-3"), ["cluster-3"]);
});

test("later approvals append to history and retries replace only their own result", () => {
  const firstPayload = { analysisId: "analysis-123", approvedClusters: [{ clusterId: "cluster-1" }] };
  const firstResult = { created: [{ clusterId: "cluster-1", issueKey: "ENG-41" }], pending: [], failures: [], conflicts: [] };
  const secondPayload = { analysisId: "analysis-123", approvedClusters: [{ clusterId: "cluster-2" }] };
  const secondResult = { created: [{ clusterId: "cluster-2", issueKey: "ENG-42" }], pending: [], failures: [], conflicts: [] };

  const firstRun = appendApprovalRun([], firstPayload, firstResult);
  const twoRuns = appendApprovalRun(firstRun, secondPayload, secondResult);
  assert.equal(twoRuns.length, 2);
  assert.equal(twoRuns[0].result.created[0].issueKey, "ENG-41");
  assert.equal(twoRuns[1].result.created[0].issueKey, "ENG-42");

  const retriedFirst = { created: [{ clusterId: "cluster-1", issueKey: "ENG-41", status: "completed" }], pending: [], failures: [], conflicts: [] };
  const updatedHistory = updateApprovalRunResult(twoRuns, 0, retriedFirst);
  assert.equal(updatedHistory.length, 2);
  assert.equal(updatedHistory[0].result.created[0].status, "completed");
  assert.equal(updatedHistory[1].payload.analysisId, "analysis-123");
  assert.equal(updatedHistory[1].result.created[0].issueKey, "ENG-42");
  assert.equal(updateApprovalRunResult(updatedHistory, 9, secondResult), updatedHistory);
});

test("clusters with prior operation responses cannot be selected for a second create", () => {
  const submitted = getPreviouslySubmittedClusterIds([
    {
      result: {
        created: [{ clusterId: "cluster-1", issueKey: "ENG-42" }],
        pending: [{ clusterId: "cluster-2", status: "needs_reconciliation" }],
        conflicts: [{ clusterId: "cluster-3", code: "approval_intent_conflict" }],
        failures: [
          { clusterId: "cluster-4", stage: "create", code: "jira_validation_rejected" },
          { clusterId: "cluster-5", stage: "validation", code: "cluster_not_approvable" }
        ]
      }
    }
  ]);

  assert.deepEqual([...submitted].sort(), ["cluster-1", "cluster-2", "cluster-3", "cluster-4"]);
});

test("approval dispatch invokes approveRecommendations exactly once for a valid review", async () => {
  const review = validReview();
  const inFlightRef = { current: false };
  const calls = [];
  const payload = {
    analysisId: review.analysis.analysisId,
    targetProjectKey: review.engineeringProjectKey,
    issueTypeId: review.issueTypeId,
    linkTypeName: review.linkTypeName,
    approvedClusters: [
      {
        clusterId: "cluster-1",
        assigneeAccountId: "account-123",
        summary: "Recurring export timeout"
      }
    ]
  };

  const result = await invokeApprovalOnce({
    validate: () => validateApprovalReview(review),
    invoke: async (...args) => {
      calls.push(args);
      return { created: [{ clusterId: "cluster-1", issueKey: "ENG-42" }], failures: [] };
    },
    payload,
    inFlightRef
  });

  assert.equal(result.status, "success");
  assert.deepEqual(calls, [["approveRecommendations", payload]]);
  assert.equal(calls.length, 1);
  assert.equal(inFlightRef.current, false);
});

test("invalid Jira metadata prevents the approval resolver call", async () => {
  const review = validReview({
    creationMetadata: {
      issueTypes: [{ id: "10002", name: "Task" }],
      linkTypes: [{ id: "10000", name: "relates to" }],
      truncated: false,
      warnings: []
    }
  });
  const calls = [];
  const result = await invokeApprovalOnce({
    validate: () => validateApprovalReview(review),
    invoke: async (...args) => {
      calls.push(args);
      return { created: [], failures: [] };
    },
    payload: { analysisId: "analysis-123" },
    inFlightRef: { current: false }
  });

  assert.equal(result.status, "invalid");
  assert.match(result.error, /issue type returned by Jira/i);
  assert.equal(calls.length, 0);
});

test("a second approval click is ignored while the first resolver call is pending", async () => {
  const review = validReview();
  const inFlightRef = { current: false };
  const calls = [];
  let releaseFirstCall;
  const firstCallResult = new Promise((resolve) => {
    releaseFirstCall = resolve;
  });
  const invoke = async (...args) => {
    calls.push(args);
    return firstCallResult;
  };

  const first = invokeApprovalOnce({
    validate: () => validateApprovalReview(review),
    invoke,
    payload: { analysisId: "analysis-123" },
    inFlightRef
  });
  const second = await invokeApprovalOnce({
    validate: () => validateApprovalReview(review),
    invoke,
    payload: { analysisId: "analysis-123" },
    inFlightRef
  });

  assert.equal(second.status, "busy");
  assert.equal(calls.length, 1);

  releaseFirstCall({ created: [], failures: [] });
  const firstResult = await first;
  assert.equal(firstResult.status, "success");
  assert.equal(calls.length, 1);
  assert.equal(inFlightRef.current, false);
});
