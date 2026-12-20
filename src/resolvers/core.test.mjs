import assert from "node:assert/strict";
import test from "node:test";

import { createResolverHandlers } from "./core.mjs";

const context = { accountId: "account-1", cloudId: "site-1" };
const secondManager = { accountId: "account-2", cloudId: "site-1" };
const scope = {
  customerProjectKeys: ["SUP"],
  engineeringProjectKeys: ["ENG"],
  targetProjectKey: "ENG",
  lookbackDays: 90
};
const cluster = {
  id: "cluster-abc123",
  title: "Recurring export timeout",
  customerIssueKeys: ["SUP-1", "SUP-2"],
  ticketCount: 2,
  sharedTerms: ["export", "timeout"],
  clusterExplanation: "The customer reports share the same export timeout evidence.",
  coverageStatus: "uncovered"
};
const recommendation = {
  clusterId: cluster.id,
  chosenDeveloper: { accountId: "dev-1", displayName: "Developer One" },
  relatedHistoricalIssueKeys: ["ENG-10", "ENG-11"],
  evidenceStatus: "supported",
  explanation: "Developer One previously worked on a related resolved issue."
};

function approvalPayload(analysisId, overrides = {}) {
  return {
    analysisId,
    targetProjectKey: "ENG",
    issueTypeId: "100",
    linkTypeName: "relates to",
    approvedClusters: [{
      clusterId: cluster.id,
      assigneeAccountId: "dev-1",
      summary: "Investigate recurring export timeouts",
      ...overrides
    }]
  };
}

function makeHarness(overrides = {}) {
  const records = new Map();
  const approvals = new Map();
  const calls = [];
  let idSequence = 0;
  let currentTime = Date.parse("2026-12-20T12:00:00.000Z");
  const storeOverrides = overrides.__store ?? {};
  const failCreatedUpdate = overrides.__failCreatedUpdate;
  const adapterOverrides = { ...overrides };
  delete adapterOverrides.__store;
  delete adapterOverrides.__failCreatedUpdate;

  const store = {
    async get(key) {
      const value = records.get(key);
      return value == null ? null : structuredClone(value);
    },
    async set(key, value) {
      records.set(key, structuredClone(value));
    },
    async getApproval(key) {
      const value = approvals.get(key);
      return value == null ? null : structuredClone(value);
    },
    async claimApproval(key, value, { now }) {
      const existing = approvals.get(key);
      if (!existing) {
        approvals.set(key, structuredClone(value));
        return { claimed: true, record: structuredClone(value) };
      }
      if (existing.status === "completed" || existing.leaseExpiresAt > now) {
        return { claimed: false, record: structuredClone(existing) };
      }
      // The fake store executes this transition synchronously, like the
      // conditional transaction contract exercised by the Forge adapter.
      approvals.set(key, structuredClone(value));
      return { claimed: true, record: structuredClone(value), recovered: true };
    },
    async updateApproval(key, token, value) {
      const existing = approvals.get(key);
      if (!existing || existing.reservationToken !== token) return false;
      if (failCreatedUpdate?.(value)) {
        throw new Error("Simulated interruption before the created issue key was persisted.");
      }
      approvals.set(key, structuredClone(value));
      return true;
    },
    ...storeOverrides
  };
  const adapter = {
    async listProjects(input) {
      calls.push(["listProjects", input]);
      return { projects: [{ id: "1", key: "SUP", name: "Support" }] };
    },
    async listAssignableUsers(input) {
      calls.push(["listAssignableUsers", input]);
      return {
        users: [
          { accountId: "dev-1", displayName: "Developer One", active: true },
          { accountId: "dev-2", displayName: "Developer Two", active: true }
        ],
        truncated: false,
        warnings: []
      };
    },
    async listIssueTypes(input) {
      calls.push(["listIssueTypes", input]);
      return { issueTypes: [{ id: "100", name: "Bug", description: "", subtask: false }], truncated: false, warnings: [] };
    },
    async listIssueLinkTypes() {
      calls.push(["listIssueLinkTypes"]);
      return { linkTypes: [{ id: "1", name: "Relates", inward: "relates to", outward: "relates to" }] };
    },
    async fetchDashboardIssues(input) {
      calls.push(["fetchDashboardIssues", input]);
      return {
        customerIssues: [],
        engineeringIssues: [],
        historicalIssues: [],
        activeWorkIssues: [],
        developers: [],
        coverage: {
          analysisComplete: true,
          customer: { fetchedCount: 2, truncated: false, failedProjectKeys: [] },
          engineering: { fetchedCount: 1, truncated: false, failedProjectKeys: [] },
          history: { issueCount: 1, truncated: false, warnings: [] },
          activeWork: { issueCount: 1, truncated: false, warnings: [] },
          warnings: []
        }
      };
    },
    async createEngineeringIssue(input) {
      calls.push(["createEngineeringIssue", input]);
      return {
        id: "99",
        key: "ENG-99",
        issueUrl: "https://example.atlassian.net/browse/ENG-99",
        idempotencyMarker: "efo-cluster-abc123",
        reused: false
      };
    },
    async reconcileEngineeringIssue(input) {
      calls.push(["reconcileEngineeringIssue", input]);
      return {
        status: "inconclusive",
        code: "jira_marker_not_visible",
        message: "No marker result is visible yet."
      };
    },
    async assignIssue(input) {
      calls.push(["assignIssue", input]);
      const error = new Error("Assignment permission missing");
      error.code = "jira_assignment_failed";
      throw error;
    },
    async linkCustomerIssues(input) {
      calls.push(["linkCustomerIssues", input]);
      return [
        { customerIssueKey: "SUP-1", success: true },
        { customerIssueKey: "SUP-2", success: false, code: "jira_link_failed", message: "Link permission missing" }
      ];
    },
    ...adapterOverrides
  };
  const handlers = createResolverHandlers({
    adapter,
    store,
    createId: () => "id-" + (++idSequence),
    now: () => currentTime,
    analyze: () => ({
      clusters: [structuredClone(cluster)],
      developerSummaries: [{
        accountId: "dev-1",
        displayName: "Developer One",
        relatedResolvedIssueKeys: ["ENG-10", "ENG-11"],
        openAssignedIssueCount: 3,
        overdueAssignedIssueCount: 1,
        workloadAsOf: "2026-12-20"
      }],
      recommendations: [structuredClone(recommendation)]
    })
  });
  return {
    handlers,
    adapter,
    store,
    records,
    approvals,
    calls,
    now: () => currentTime,
    advanceTime: (milliseconds) => { currentTime += milliseconds; }
  };
}

test("dashboard returns analysis and stores a user/site-scoped snapshot", async () => {
  const { handlers, records, calls } = makeHarness();
  const result = await handlers.getDashboardData(scope, context);

  assert.equal(result.analysisId, "id-1");
  assert.equal(result.coverage.analysisComplete, true);
  assert.equal(result.clusters[0].coverageStatus, "uncovered");
  assert.equal(result.recommendations.length, 1);
  const analysisKey = [...records.keys()].find((key) => key.startsWith("efo:analysis:"));
  assert.match(analysisKey, /^efo:analysis:[a-f0-9]{64}$/u);
  assert.equal(calls.filter(([name]) => name === "fetchDashboardIssues").length, 1);
});

test("incomplete Jira retrieval withholds uncovered status and all owner recommendations", async () => {
  const { handlers } = makeHarness({
    async fetchDashboardIssues() {
      return {
        customerIssues: [],
        engineeringIssues: [],
        historicalIssues: [],
        activeWorkIssues: [],
        developers: [],
        coverage: { analysisComplete: false, warnings: ["ENG retrieval was truncated"] }
      };
    }
  });
  const result = await handlers.getDashboardData(scope, context);

  assert.equal(result.clusters[0].coverageStatus, "incomplete");
  assert.equal(result.recommendations.length, 0);
  assert.match(result.clusters[0].coverageExplanation, /retrieval was incomplete/u);
});

test("project creation metadata joins project issue types and site link types", async () => {
  const { handlers } = makeHarness();
  const result = await handlers.getProjectCreationMetadata({ projectKey: "ENG" });

  assert.deepEqual(result.issueTypes.map((item) => item.id), ["100"]);
  assert.equal(result.linkTypes[0].name, "Relates");
});

test("approval persists creation, assignment and link outcomes separately", async () => {
  const { handlers, approvals, calls } = makeHarness();
  const analysis = await handlers.getDashboardData(scope, context);
  const result = await handlers.approveRecommendations(approvalPayload(analysis.analysisId), context);

  assert.equal(result.created.length, 1);
  assert.equal(result.created[0].issueKey, "ENG-99");
  assert.equal(result.created[0].creation.status, "succeeded");
  assert.equal(result.created[0].assignment.success, false);
  assert.deepEqual(result.created[0].linkedCustomerIssueKeys, ["SUP-1"]);
  assert.equal(result.created[0].failedCustomerIssueLinks.length, 1);
  assert.deepEqual(result.failures.map((item) => item.stage), ["assign", "link"]);

  const saved = [...approvals.values()][0];
  assert.equal(saved.status, "partial");
  assert.equal(saved.issueKey, "ENG-99");
  assert.equal(saved.creation.status, "succeeded");
  assert.equal(saved.assignment.status, "failed");
  assert.equal(saved.links.status, "partial");

  const createCall = calls.find(([name]) => name === "createEngineeringIssue")[1];
  assert.equal(createCall.idempotencyMarker, cluster.id);
  assert.equal(createCall.description.type, "doc");
  const descriptionText = createCall.description.content
    .map((block) => block.content?.[0]?.text ?? "")
    .join("\n");
  assert.match(descriptionText, /Original recommended developer: Developer One \(dev-1\)/u);
  assert.match(descriptionText, /Historical assignment evidence supporting the original recommendation: ENG-10, ENG-11/u);
  assert.match(descriptionText, /Manager-selected final owner: Developer One \(dev-1\)/u);
});

test("approval reports a snapshot belonging to another Jira account without creating an issue", async () => {
  const { handlers, calls } = makeHarness();
  const analysis = await handlers.getDashboardData(scope, context);
  const result = await handlers.approveRecommendations(
    approvalPayload(analysis.analysisId),
    secondManager
  );

  assert.equal(result.created.length, 0);
  assert.equal(result.failures.length, 1);
  assert.equal(result.failures[0].stage, "validation");
  assert.match(result.failures[0].message, /not found/u);
  assert.equal(calls.some(([name]) => name === "createEngineeringIssue"), false);
});

test("approval rejects an owner not present in the current assignable-user list", async () => {
  const { handlers } = makeHarness();
  const analysis = await handlers.getDashboardData(scope, context);
  const result = await handlers.approveRecommendations(
    approvalPayload(analysis.analysisId, { assigneeAccountId: "dev-outside-project" }),
    context
  );
  assert.equal(result.created.length, 0);
  assert.equal(result.failures[0].code, "assignee_not_assignable");
});

test("concurrent managers cannot independently create the same site-project-cluster operation", async () => {
  let releaseCreate;
  let createStarted;
  const started = new Promise((resolve) => { createStarted = resolve; });
  const createGate = new Promise((resolve) => { releaseCreate = resolve; });
  let createCalls = 0;
  const { handlers } = makeHarness({
    async createEngineeringIssue() {
      createCalls += 1;
      createStarted();
      await createGate;
      return {
        key: "ENG-99",
        issueUrl: "https://example.atlassian.net/browse/ENG-99",
        idempotencyMarker: cluster.id,
        reused: false
      };
    },
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues() {
      return cluster.customerIssueKeys.map((customerIssueKey) => ({ customerIssueKey, success: true }));
    }
  });
  const firstAnalysis = await handlers.getDashboardData(scope, context);
  const secondAnalysis = await handlers.getDashboardData(scope, secondManager);

  const firstApproval = handlers.approveRecommendations(approvalPayload(firstAnalysis.analysisId), context);
  await started;
  const secondResult = await handlers.approveRecommendations(approvalPayload(secondAnalysis.analysisId), secondManager);

  assert.equal(createCalls, 1);
  assert.equal(secondResult.pending.length, 1);
  assert.equal(secondResult.pending[0].clusterId, cluster.id);

  releaseCreate();
  const firstResult = await firstApproval;
  assert.equal(firstResult.created[0].issueKey, "ENG-99");
});

test("repeated completed approval returns the saved operation without Jira writes", async () => {
  const { handlers, calls } = makeHarness({
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues() {
      return cluster.customerIssueKeys.map((customerIssueKey) => ({ customerIssueKey, success: true }));
    }
  });
  const analysis = await handlers.getDashboardData(scope, context);
  const payload = approvalPayload(analysis.analysisId);
  const first = await handlers.approveRecommendations(payload, context);
  const writeCallsAfterFirst = calls.filter(([name]) =>
    ["createEngineeringIssue", "assignIssue", "linkCustomerIssues"].includes(name)
  ).length;
  const repeated = await handlers.approveRecommendations(payload, secondManager);

  assert.equal(first.created[0].status, "completed");
  assert.equal(repeated.created[0].issueKey, "ENG-99");
  assert.equal(repeated.created[0].alreadyProcessed, true);
  assert.equal(repeated.pending.length, 0);
  assert.equal(calls.filter(([name]) =>
    ["createEngineeringIssue", "assignIssue", "linkCustomerIssues"].includes(name)
  ).length, writeCallsAfterFirst);
});

test("interrupted creation recovers by rechecking the Jira marker before retrying create", async () => {
  let actualCreates = 0;
  let createAttempts = 0;
  const { handlers, approvals } = makeHarness({
    async createEngineeringIssue() {
      createAttempts += 1;
      if (createAttempts === 1) {
        actualCreates += 1;
        const error = new Error("Jira created the issue but the response was lost.");
        error.code = "jira_response_lost";
        throw error;
      }
      return {
        key: "ENG-99",
        issueUrl: "https://example.atlassian.net/browse/ENG-99",
        idempotencyMarker: cluster.id,
        reused: true
      };
    },
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues() {
      return cluster.customerIssueKeys.map((customerIssueKey) => ({ customerIssueKey, success: true }));
    }
  });
  const analysis = await handlers.getDashboardData(scope, context);
  const payload = approvalPayload(analysis.analysisId);
  const first = await handlers.approveRecommendations(payload, context);
  assert.equal(first.created.length, 0);
  assert.equal(first.failures[0].stage, "create");
  assert.equal([...approvals.values()][0].creation.status, "failed");

  const recovered = await handlers.approveRecommendations(payload, context);
  assert.equal(createAttempts, 2);
  assert.equal(actualCreates, 1);
  assert.equal(recovered.created[0].issueKey, "ENG-99");
  assert.equal(recovered.created[0].creation.reused, true);
  assert.equal(recovered.created[0].status, "completed");
});

test("assignment failure recovery retries assignment without recreating the issue", async () => {
  let createCalls = 0;
  let assignmentCalls = 0;
  const { handlers } = makeHarness({
    async createEngineeringIssue() {
      createCalls += 1;
      return { key: "ENG-99", issueUrl: "https://example.atlassian.net/browse/ENG-99", reused: false };
    },
    async assignIssue(input) {
      assignmentCalls += 1;
      if (assignmentCalls === 1) throw new Error("Temporary assign permission failure");
      return { ...input, success: true };
    },
    async linkCustomerIssues() {
      return cluster.customerIssueKeys.map((customerIssueKey) => ({ customerIssueKey, success: true }));
    }
  });
  const analysis = await handlers.getDashboardData(scope, context);
  const payload = approvalPayload(analysis.analysisId);
  const first = await handlers.approveRecommendations(payload, context);
  assert.equal(first.created[0].assignment.success, false);
  assert.equal(first.created[0].status, "partial");

  const recovered = await handlers.approveRecommendations(payload, context);
  assert.equal(createCalls, 1);
  assert.equal(assignmentCalls, 2);
  assert.equal(recovered.created[0].assignment.success, true);
  assert.equal(recovered.created[0].status, "completed");
});

test("partial link recovery retries missing links without recreating the issue", async () => {
  let createCalls = 0;
  let linkCalls = 0;
  const { handlers } = makeHarness({
    async createEngineeringIssue() {
      createCalls += 1;
      return { key: "ENG-99", issueUrl: "https://example.atlassian.net/browse/ENG-99", reused: false };
    },
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues() {
      linkCalls += 1;
      if (linkCalls === 1) {
        return [
          { customerIssueKey: "SUP-1", success: true },
          { customerIssueKey: "SUP-2", success: false, code: "jira_link_failed", message: "Temporary link failure" }
        ];
      }
      return cluster.customerIssueKeys.map((customerIssueKey) => ({
        customerIssueKey,
        success: true,
        alreadyLinked: customerIssueKey === "SUP-1"
      }));
    }
  });
  const analysis = await handlers.getDashboardData(scope, context);
  const payload = approvalPayload(analysis.analysisId);
  const first = await handlers.approveRecommendations(payload, context);
  assert.deepEqual(first.created[0].linkedCustomerIssueKeys, ["SUP-1"]);

  const recovered = await handlers.approveRecommendations(payload, context);
  assert.equal(createCalls, 1);
  assert.equal(linkCalls, 2);
  assert.deepEqual(recovered.created[0].linkedCustomerIssueKeys, ["SUP-1", "SUP-2"]);
  assert.equal(recovered.created[0].status, "completed");
});
