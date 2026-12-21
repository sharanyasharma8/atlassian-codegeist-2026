import assert from "node:assert/strict";
import test from "node:test";

import { createResolverHandlers, runApprovalRetentionPages } from "./core.mjs";
import { analyzeEngineeringFlow } from "../engine/index.mjs";
import { createJiraAdapter } from "../jira/adapter-core.mjs";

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
  const analysisOverride = overrides.__analysis;
  const analyzeOverride = overrides.__analyze;
  const analysisSequence = overrides.__analysisSequence;
  let analysisSequenceIndex = 0;
  const adapterOverrides = { ...overrides };
  delete adapterOverrides.__store;
  delete adapterOverrides.__failCreatedUpdate;
  delete adapterOverrides.__analysis;
  delete adapterOverrides.__analyze;
  delete adapterOverrides.__analysisSequence;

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
    async compactApprovalRecord(key, { completedAt }) {
      const value = approvals.get(key);
      if (!value || value.schemaVersion !== 2 ||
          value.status !== "completed" || value.completedAt !== completedAt) {
        return { record: value == null ? null : structuredClone(value), compacted: false };
      }
      const tombstone = {
        schemaVersion: 3,
        recordType: "deduplication_tombstone",
        operationHash: key.slice("efo:approval:".length),
        status: "completed",
        completedAt
      };
      approvals.set(key, tombstone);
      return { record: structuredClone(tombstone), compacted: true };
    },
    async compactExpiredApprovals({ before, limit = 100 }) {
      const expired = [...approvals.entries()]
        .filter(([, value]) =>
          value?.schemaVersion === 2 &&
          value.status === "completed" &&
          typeof value.completedAt === "string" &&
          value.completedAt < before
        )
        .slice(0, limit);
      for (const [key, value] of expired) {
        approvals.set(key, {
          schemaVersion: 3,
          recordType: "deduplication_tombstone",
          operationHash: key.slice("efo:approval:".length),
          status: "completed",
          completedAt: value.completedAt
        });
      }
      return { examined: expired.length, compacted: expired.length };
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
    async checkEngineeringIssueVisibility(input) {
      calls.push(["checkEngineeringIssueVisibility", input]);
      return { visible: true };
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
    analyze: analyzeOverride ?? (() => analysisSequence
      ? structuredClone(analysisSequence[Math.min(analysisSequenceIndex++, analysisSequence.length - 1)])
      : analysisOverride
        ? structuredClone(analysisOverride)
        : ({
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
      }))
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

test("approval cannot read an analysis snapshot from another Jira site", async () => {
  const { handlers, calls } = makeHarness();
  const analysis = await handlers.getDashboardData(scope, context);
  const otherSite = { accountId: context.accountId, cloudId: "site-2" };
  const result = await handlers.approveRecommendations(
    approvalPayload(analysis.analysisId),
    otherSite
  );

  assert.equal(result.created.length, 0);
  assert.equal(result.failures.length, 1);
  assert.equal(result.failures[0].stage, "validation");
  assert.match(result.failures[0].message, /not found/u);
  assert.equal(calls.some(([name]) => name === "createEngineeringIssue"), false);
});

test("approval rejects a stored snapshot with no finite expiry", async () => {
  const { handlers, records, calls } = makeHarness();
  const analysis = await handlers.getDashboardData(scope, context);
  const [snapshotKey, snapshot] = [...records.entries()][0];
  records.set(snapshotKey, { ...snapshot, expiresAt: undefined });

  const result = await handlers.approveRecommendations(
    approvalPayload(analysis.analysisId),
    context
  );

  assert.equal(result.created.length, 0);
  assert.equal(result.failures.length, 1);
  assert.equal(result.failures[0].stage, "validation");
  assert.match(result.failures[0].message, /expired/u);
  assert.equal(calls.some(([name]) => name === "createEngineeringIssue"), false);
});

test("approval rejects a stored snapshot whose analysis ID does not match its key", async () => {
  const { handlers, records, calls } = makeHarness();
  const analysis = await handlers.getDashboardData(scope, context);
  const [snapshotKey, snapshot] = [...records.entries()][0];
  records.set(snapshotKey, { ...snapshot, analysisId: "different-analysis" });

  const result = await handlers.approveRecommendations(
    approvalPayload(analysis.analysisId),
    context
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
  assert.deepEqual(secondResult, {
    created: [{
      clusterId: cluster.id,
      status: "completed",
      alreadyProcessed: true,
      redacted: true
    }],
    failures: [],
    pending: [],
    conflicts: []
  });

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
  const repeated = await handlers.approveRecommendations(payload, context);

  assert.equal(first.created[0].status, "completed");
  assert.equal(repeated.created[0].issueKey, "ENG-99");
  assert.equal(repeated.created[0].alreadyProcessed, true);
  assert.equal(repeated.pending.length, 0);
  assert.equal(calls.filter(([name]) =>
    ["createEngineeringIssue", "assignIssue", "linkCustomerIssues"].includes(name)
  ).length, writeCallsAfterFirst);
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

test("definitive create failure exposes known pending state and can be safely retried", async () => {
  let createCalls = 0;
  let reconcileCalls = 0;
  const { handlers, approvals } = makeHarness({
    async createEngineeringIssue() {
      createCalls += 1;
      if (createCalls === 1) {
        const error = new Error("Jira definitively rejected the request because a required field was unavailable.");
        error.code = "jira_required_field_missing";
        throw error;
      }
      return {
        key: "ENG-99",
        issueUrl: "https://example.atlassian.net/browse/ENG-99",
        idempotencyMarker: cluster.id,
        reused: false
      };
    },
    async reconcileEngineeringIssue() {
      reconcileCalls += 1;
      return {
        status: "inconclusive",
        code: "unexpected_reconciliation",
        message: "A known create failure must not enter reconciliation."
      };
    },
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues(input) {
      return input.customerIssueKeys.map((customerIssueKey) => ({ customerIssueKey, success: true }));
    }
  });
  const analysis = await handlers.getDashboardData(scope, context);
  const payload = approvalPayload(analysis.analysisId);

  const first = await handlers.approveRecommendations(payload, context);
  assert.equal(createCalls, 1);
  assert.equal(reconcileCalls, 0);
  assert.equal(first.created.length, 0);
  assert.equal(first.failures[0].stage, "create");
  assert.equal(first.failures[0].code, "jira_required_field_missing");
  assert.deepEqual(first.pending[0].creation, {
    status: "failed",
    outcomeUnknown: false,
    reconciliationRequired: false,
    code: "jira_required_field_missing",
    message: "Jira definitively rejected the request because a required field was unavailable."
  });
  assert.equal([...approvals.values()][0].creation.status, "failed");

  // The underlying known rejection is corrected; the next invocation may
  // safely attempt create again without marker reconciliation.
  const second = await handlers.approveRecommendations(payload, context);
  assert.equal(createCalls, 2);
  assert.equal(reconcileCalls, 0);
  assert.equal(second.created[0].issueKey, "ENG-99");
  assert.equal(second.created[0].status, "completed");
  assert.equal(second.pending.length, 0);
});

test("colon-form Jira account IDs produce valid Forge snapshot keys and can approve", async () => {
  const colonContext = { accountId: "557058:9f8c2d4a:service-user", cloudId: "site-1" };
  const { handlers, records } = makeHarness({
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues() {
      return cluster.customerIssueKeys.map((customerIssueKey) => ({ customerIssueKey, success: true }));
    }
  });
  const analysis = await handlers.getDashboardData(scope, colonContext);
  const keys = [...records.keys()];
  assert.ok(keys.some((key) => key.startsWith("efo:analysis:")));
  assert.ok(keys.every((key) => /^[a-zA-Z0-9:._\s#-]+$/u.test(key)));
  assert.ok(keys.every((key) => !key.includes("%3A") && !key.includes("%")));

  const result = await handlers.approveRecommendations(approvalPayload(analysis.analysisId), colonContext);
  assert.equal(result.created[0].issueKey, "ENG-99");
});

test("same cluster from two managers with different owners returns an explicit intent conflict", async () => {
  let creates = 0;
  const { handlers } = makeHarness({
    async createEngineeringIssue() {
      creates += 1;
      return { key: "ENG-99", issueUrl: "https://example.atlassian.net/browse/ENG-99", reused: false };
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

  const first = await handlers.approveRecommendations(approvalPayload(firstAnalysis.analysisId), context);
  assert.equal(first.created[0].status, "completed");

  const second = await handlers.approveRecommendations(
    approvalPayload(secondAnalysis.analysisId, { assigneeAccountId: "dev-2" }),
    secondManager
  );
  assert.equal(creates, 1);
  assert.equal(second.conflicts.length, 1);
  assert.equal(second.conflicts[0].code, "approval_intent_conflict");
  assert.equal(second.conflicts[0].existingIntent.assigneeAccountId, "dev-1");
  assert.equal(second.conflicts[0].submittedIntent.assigneeAccountId, "dev-2");
  assert.match(second.conflicts[0].message, /newly submitted selection was not applied/u);
});

test("different summaries across snapshots return an explicit intent conflict", async () => {
  let creates = 0;
  const { handlers } = makeHarness({
    async createEngineeringIssue() {
      creates += 1;
      return { key: "ENG-99", issueUrl: "https://example.atlassian.net/browse/ENG-99", reused: false };
    },
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues() {
      return cluster.customerIssueKeys.map((customerIssueKey) => ({ customerIssueKey, success: true }));
    }
  });
  const firstAnalysis = await handlers.getDashboardData(scope, context);
  const secondAnalysis = await handlers.getDashboardData(scope, context);
  await handlers.approveRecommendations(
    approvalPayload(firstAnalysis.analysisId, { summary: "Investigate export timeouts" }),
    context
  );
  const second = await handlers.approveRecommendations(
    approvalPayload(secondAnalysis.analysisId, { summary: "Investigate billing failures" }),
    context
  );

  assert.equal(creates, 1);
  assert.equal(second.conflicts[0].code, "approval_intent_conflict");
  assert.equal(second.conflicts[0].existingIntent.summary, "Investigate export timeouts");
  assert.equal(second.conflicts[0].submittedIntent.summary, "Investigate billing failures");
});

test("issue type changes are returned with saved and submitted intent values", async () => {
  let creates = 0;
  const { handlers } = makeHarness({
    async listIssueTypes() {
      return {
        issueTypes: [
          { id: "100", name: "Bug" },
          { id: "101", name: "Task" }
        ],
        truncated: false,
        warnings: []
      };
    },
    async createEngineeringIssue() {
      creates += 1;
      return { key: "ENG-99", reused: false };
    },
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues(input) {
      return input.customerIssueKeys.map((customerIssueKey) => ({ customerIssueKey, success: true }));
    }
  });
  const firstAnalysis = await handlers.getDashboardData(scope, context);
  const secondAnalysis = await handlers.getDashboardData(scope, context);
  await handlers.approveRecommendations(approvalPayload(firstAnalysis.analysisId), context);
  const changedPayload = approvalPayload(secondAnalysis.analysisId);
  changedPayload.issueTypeId = "101";
  const result = await handlers.approveRecommendations(changedPayload, context);

  assert.equal(creates, 1);
  assert.deepEqual(result.conflicts[0].changedFields, [{
    field: "issueTypeId",
    savedValue: "100",
    submittedValue: "101"
  }]);
  assert.equal(result.conflicts[0].existingIntent.issueTypeId, "100");
  assert.equal(result.conflicts[0].submittedIntent.issueTypeId, "101");
});

test("link type changes are returned with saved and submitted intent values", async () => {
  let creates = 0;
  const { handlers } = makeHarness({
    async listIssueLinkTypes() {
      return {
        linkTypes: [
          { id: "1", name: "Relates", inward: "relates to", outward: "relates to" },
          { id: "2", name: "Blocks", inward: "is blocked by", outward: "blocks" }
        ]
      };
    },
    async createEngineeringIssue() {
      creates += 1;
      return { key: "ENG-99", reused: false };
    },
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues(input) {
      return input.customerIssueKeys.map((customerIssueKey) => ({ customerIssueKey, success: true }));
    }
  });
  const firstAnalysis = await handlers.getDashboardData(scope, context);
  const secondAnalysis = await handlers.getDashboardData(scope, context);
  await handlers.approveRecommendations(approvalPayload(firstAnalysis.analysisId), context);
  const changedPayload = approvalPayload(secondAnalysis.analysisId);
  changedPayload.linkTypeName = "blocks";
  const result = await handlers.approveRecommendations(changedPayload, context);

  assert.equal(creates, 1);
  assert.deepEqual(result.conflicts[0].changedFields, [{
    field: "linkTypeName",
    savedValue: "relates to",
    submittedValue: "blocks"
  }]);
  assert.equal(result.conflicts[0].existingIntent.linkTypeName, "relates to");
  assert.equal(result.conflicts[0].submittedIntent.linkTypeName, "blocks");
});

test("customer issue-key changes across snapshots are returned in full", async () => {
  let creates = 0;
  const { handlers, records } = makeHarness({
    async createEngineeringIssue() {
      creates += 1;
      return { key: "ENG-99", reused: false };
    },
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues(input) {
      return input.customerIssueKeys.map((customerIssueKey) => ({ customerIssueKey, success: true }));
    }
  });
  const firstAnalysis = await handlers.getDashboardData(scope, context);
  const secondAnalysis = await handlers.getDashboardData(scope, context);
  await handlers.approveRecommendations(approvalPayload(firstAnalysis.analysisId), context);

  for (const [key, snapshot] of records.entries()) {
    if (snapshot.analysisId === secondAnalysis.analysisId) {
      snapshot.clusters[0].customerIssueKeys = ["SUP-1", "SUP-3"];
      records.set(key, snapshot);
    }
  }

  const result = await handlers.approveRecommendations(
    approvalPayload(secondAnalysis.analysisId),
    context
  );

  assert.equal(creates, 1);
  assert.deepEqual(result.conflicts[0].changedFields, [{
    field: "customerIssueKeys",
    savedValue: ["SUP-1", "SUP-2"],
    submittedValue: ["SUP-1", "SUP-3"]
  }]);
  assert.deepEqual(result.conflicts[0].existingIntent.customerIssueKeys, ["SUP-1", "SUP-2"]);
  assert.deepEqual(result.conflicts[0].submittedIntent.customerIssueKeys, ["SUP-1", "SUP-3"]);
});

test("multiple approved clusters are rejected before any Jira approval calls", async () => {
  const { handlers, calls } = makeHarness();
  const analysis = await handlers.getDashboardData(scope, context);
  const payload = approvalPayload(analysis.analysisId);
  payload.approvedClusters.push({
    clusterId: "cluster-extra",
    assigneeAccountId: "dev-2",
    summary: "Investigate another customer issue"
  });
  const callsBeforeApproval = calls.length;

  const result = await handlers.approveRecommendations(payload, context);

  assert.equal(result.failures.length, 1);
  assert.equal(result.failures[0].code, "approval_cluster_limit_exceeded");
  assert.equal(result.failures[0].maxApprovedClusters, 1);
  assert.equal(result.failures[0].submittedClusterCount, 2);
  assert.deepEqual(result.failures[0].clusterIds, [cluster.id, "cluster-extra"]);
  assert.equal(calls.length, callsBeforeApproval);
});

test("duplicate-marker reconciliation-required errors persist needs_reconciliation without retrying create", async () => {
  let createCalls = 0;
  let reconcileCalls = 0;
  const { handlers, approvals, advanceTime } = makeHarness({
    async createEngineeringIssue() {
      createCalls += 1;
      const error = new Error("Multiple Jira issues carry this idempotency marker.");
      error.code = "jira_duplicate_marker";
      error.reconciliationRequired = true;
      throw error;
    },
    async reconcileEngineeringIssue() {
      reconcileCalls += 1;
      return {
        status: "inconclusive",
        code: "jira_duplicate_marker",
        message: "Multiple marker matches require manual reconciliation."
      };
    }
  });
  const analysis = await handlers.getDashboardData(scope, context);
  const first = await handlers.approveRecommendations(approvalPayload(analysis.analysisId), context);
  const saved = [...approvals.values()][0];

  assert.equal(createCalls, 1);
  assert.equal(saved.status, "needs_reconciliation");
  assert.equal(saved.creation.status, "needs_reconciliation");
  assert.equal(saved.creation.reconciliationRequired, true);
  assert.equal(saved.creation.outcomeUnknown, false);
  assert.equal(first.failures[0].stage, "reconcile");
  assert.equal(first.failures[0].code, "jira_duplicate_marker");
  assert.equal(first.pending[0].status, "needs_reconciliation");
  assert.deepEqual(first.pending[0].creation, {
    status: "needs_reconciliation",
    outcomeUnknown: false,
    reconciliationRequired: true,
    code: "jira_duplicate_marker",
    message: "Multiple Jira issues carry this idempotency marker."
  });

  advanceTime(6 * 60 * 1000);
  const retry = await handlers.approveRecommendations(approvalPayload(analysis.analysisId), context);
  assert.equal(createCalls, 1);
  assert.equal(reconcileCalls, 1);
  assert.equal(retry.failures[0].stage, "reconcile");
  assert.equal(retry.failures[0].code, "jira_duplicate_marker");
  assert.equal(retry.pending[0].status, "needs_reconciliation");
  assert.deepEqual(retry.pending[0].creation, {
    status: "needs_reconciliation",
    outcomeUnknown: false,
    reconciliationRequired: true,
    code: "jira_duplicate_marker",
    message: "Multiple marker matches require manual reconciliation."
  });
});

test("concurrent initial claims are serialized and only one manager creates the issue", async () => {
  let releaseCreate;
  let createStarted;
  const started = new Promise((resolve) => { createStarted = resolve; });
  const gate = new Promise((resolve) => { releaseCreate = resolve; });
  let createCalls = 0;
  const { handlers } = makeHarness({
    async createEngineeringIssue() {
      createCalls += 1;
      createStarted();
      await gate;
      return { key: "ENG-99", issueUrl: "https://example.atlassian.net/browse/ENG-99", reused: false };
    },
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues() {
      return cluster.customerIssueKeys.map((customerIssueKey) => ({ customerIssueKey, success: true }));
    }
  });
  const [firstAnalysis, secondAnalysis] = await Promise.all([
    handlers.getDashboardData(scope, context),
    handlers.getDashboardData(scope, secondManager)
  ]);

  const first = handlers.approveRecommendations(approvalPayload(firstAnalysis.analysisId), context);
  await started;
  const second = await handlers.approveRecommendations(approvalPayload(secondAnalysis.analysisId), secondManager);
  assert.equal(createCalls, 1);
  assert.deepEqual(second, {
    created: [{
      clusterId: cluster.id,
      status: "completed",
      alreadyProcessed: true,
      redacted: true
    }],
    failures: [],
    pending: [],
    conflicts: []
  });

  releaseCreate();
  await first;
  assert.equal(createCalls, 1);
});

test("a cross-manager conflicting initial approval is redacted before the issue key exists", async () => {
  let createCalls = 0;
  let releaseCreate;
  let createStarted;
  const started = new Promise((resolve) => { createStarted = resolve; });
  const createGate = new Promise((resolve) => { releaseCreate = resolve; });
  const { handlers } = makeHarness({
    async createEngineeringIssue() {
      createCalls += 1;
      createStarted();
      await createGate;
      return { key: "ENG-99", issueUrl: "https://example.atlassian.net/browse/ENG-99", reused: false };
    },
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues() {
      return cluster.customerIssueKeys.map((customerIssueKey) => ({ customerIssueKey, success: true }));
    }
  });
  const [analysis1, analysis2] = await Promise.all([
    handlers.getDashboardData(scope, context),
    handlers.getDashboardData(scope, secondManager)
  ]);

  const first = handlers.approveRecommendations(approvalPayload(analysis1.analysisId), context);
  await started;
  const second = await handlers.approveRecommendations(
    approvalPayload(analysis2.analysisId, { assigneeAccountId: "dev-2" }),
    secondManager
  );

  assert.equal(createCalls, 1);
  assert.deepEqual(second, {
    created: [{
      clusterId: cluster.id,
      status: "completed",
      alreadyProcessed: true,
      redacted: true
    }],
    failures: [],
    pending: [],
    conflicts: []
  });
  releaseCreate();
  const firstResult = await first;
  assert.equal(firstResult.created[0].issueKey, "ENG-99");
  assert.equal(createCalls, 1);
});

test("concurrent recovery attempts cannot both take over one expired reservation", async () => {
  let createCalls = 0;
  let assignmentCalls = 0;
  let releaseAssignment;
  let recoveryStarted;
  const started = new Promise((resolve) => { recoveryStarted = resolve; });
  const gate = new Promise((resolve) => { releaseAssignment = resolve; });
  const { handlers, advanceTime } = makeHarness({
    async createEngineeringIssue() {
      createCalls += 1;
      return { key: "ENG-99", issueUrl: "https://example.atlassian.net/browse/ENG-99", reused: false };
    },
    async assignIssue(input) {
      assignmentCalls += 1;
      if (assignmentCalls === 1) throw new Error("Initial assignment fails.");
      recoveryStarted();
      await gate;
      return { ...input, success: true };
    },
    async linkCustomerIssues() {
      return cluster.customerIssueKeys.map((customerIssueKey) => ({ customerIssueKey, success: true }));
    }
  });
  const analysis = await handlers.getDashboardData(scope, context);
  const payload = approvalPayload(analysis.analysisId);
  const first = await handlers.approveRecommendations(payload, context);
  assert.equal(first.created[0].status, "partial");
  advanceTime(6 * 60 * 1000);

  const recovery1 = handlers.approveRecommendations(payload, context);
  await started;
  const recovery2 = await handlers.approveRecommendations(payload, context);
  assert.equal(recovery2.pending.length, 1);
  releaseAssignment();
  const recovered = await recovery1;

  assert.equal(createCalls, 1);
  assert.equal(assignmentCalls, 2);
  assert.equal(recovered.created[0].status, "completed");
});

test("stale reservation cannot persist over a newer recovery token", async () => {
  let releaseCreate;
  let createStarted;
  const started = new Promise((resolve) => { createStarted = resolve; });
  const gate = new Promise((resolve) => { releaseCreate = resolve; });
  const { handlers, approvals, store, now } = makeHarness({
    async createEngineeringIssue() {
      createStarted();
      await gate;
      return { key: "ENG-99", issueUrl: "https://example.atlassian.net/browse/ENG-99", reused: false };
    }
  });
  const analysis = await handlers.getDashboardData(scope, context);
  const pending = handlers.approveRecommendations(approvalPayload(analysis.analysisId), context);
  await started;

  const [operationKey, oldRecord] = [...approvals.entries()][0];
  approvals.set(operationKey, { ...oldRecord, leaseExpiresAt: now() - 1 });
  const newer = {
    ...oldRecord,
    status: "recovering",
    reservationToken: "new-reservation-token",
    leaseExpiresAt: now() + 5 * 60 * 1000
  };
  const claim = await store.claimApproval(operationKey, newer, { now: now() });
  assert.equal(claim.claimed, true);

  releaseCreate();
  const result = await pending;
  const saved = approvals.get(operationKey);
  assert.equal(saved.reservationToken, "new-reservation-token");
  assert.equal(saved.status, "recovering");
  assert.equal(saved.issueKey, undefined);
  assert.ok(result.failures.some((failure) => failure.stage === "recovery"));
});

test("interruption after Jira creates the issue but before key persistence reconciles instead of creating again", async () => {
  let createCalls = 0;
  let failOnce = true;
  let reconciliations = 0;
  const { handlers, approvals, advanceTime } = makeHarness({
    __failCreatedUpdate(value) {
      if (value.status === "created" && failOnce) {
        failOnce = false;
        return true;
      }
      return false;
    },
    async createEngineeringIssue() {
      createCalls += 1;
      return { key: "ENG-99", issueUrl: "https://example.atlassian.net/browse/ENG-99", reused: false };
    },
    async reconcileEngineeringIssue() {
      reconciliations += 1;
      return {
        status: "found",
        issue: { key: "ENG-99", issueUrl: "https://example.atlassian.net/browse/ENG-99", reused: true }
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
  const interrupted = [...approvals.values()][0];
  assert.equal(interrupted.status, "creating");
  assert.equal(interrupted.creation.status, "in_progress");
  assert.equal(interrupted.issueKey, undefined);
  assert.ok(first.failures.some((failure) => failure.stage === "recovery"));

  advanceTime(6 * 60 * 1000);
  const recovered = await handlers.approveRecommendations(payload, context);
  assert.equal(createCalls, 1);
  assert.equal(reconciliations, 1);
  assert.equal(recovered.created[0].issueKey, "ENG-99");
  assert.equal(recovered.created[0].creation.recoveredFromMarker, true);
});

test("lost create response plus empty marker search stays needs_reconciliation and never creates again", async () => {
  let createCalls = 0;
  let reconcileCalls = 0;
  const { handlers, approvals, advanceTime } = makeHarness({
    async createEngineeringIssue() {
      createCalls += 1;
      const error = new Error("Jira may have created the issue before the response was lost.");
      error.code = "jira_network_error";
      error.outcomeUnknown = true;
      throw error;
    },
    async reconcileEngineeringIssue() {
      reconcileCalls += 1;
      return {
        status: "inconclusive",
        code: "jira_marker_not_visible",
        message: "No marker result is visible yet."
      };
    }
  });
  const analysis = await handlers.getDashboardData(scope, context);
  const payload = approvalPayload(analysis.analysisId);
  const first = await handlers.approveRecommendations(payload, context);
  assert.equal([...approvals.values()][0].creation.status, "needs_reconciliation");
  assert.deepEqual(first.pending[0].creation, {
    status: "needs_reconciliation",
    outcomeUnknown: true,
    reconciliationRequired: false,
    code: "jira_network_error",
    message: "Jira may have created the issue before the response was lost."
  });
  assert.equal(first.failures[0].stage, "reconcile");
  assert.equal(createCalls, 1);

  advanceTime(6 * 60 * 1000);
  const retry = await handlers.approveRecommendations(payload, context);
  assert.equal(retry.pending[0].status, "needs_reconciliation");
  assert.equal(retry.failures[0].stage, "reconcile");
  assert.deepEqual(retry.pending[0].creation, {
    status: "needs_reconciliation",
    outcomeUnknown: true,
    reconciliationRequired: false,
    code: "jira_marker_not_visible",
    message: "No marker result is visible yet."
  });
  assert.equal(createCalls, 1);
  assert.equal(reconcileCalls, 1);
});

test("existing marker found during recovery completes without a second Jira create", async () => {
  let createCalls = 0;
  let reconcileCalls = 0;
  const { handlers, advanceTime } = makeHarness({
    async createEngineeringIssue() {
      createCalls += 1;
      const error = new Error("Create response was lost.");
      error.outcomeUnknown = true;
      throw error;
    },
    async reconcileEngineeringIssue() {
      reconcileCalls += 1;
      return {
        status: "found",
        issue: { key: "ENG-99", issueUrl: "https://example.atlassian.net/browse/ENG-99", reused: true }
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
  await handlers.approveRecommendations(payload, context);
  advanceTime(6 * 60 * 1000);
  const recovered = await handlers.approveRecommendations(payload, context);

  assert.equal(createCalls, 1);
  assert.equal(reconcileCalls, 1);
  assert.equal(recovered.created[0].issueKey, "ENG-99");
  assert.equal(recovered.created[0].creation.recoveredFromMarker, true);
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

test("approves different clusters sequentially from one analysis and does not recreate a completed cluster", async () => {
  const secondCluster = {
    ...structuredClone(cluster),
    id: "cluster-def456",
    title: "Inventory synchronization delay",
    customerIssueKeys: ["SUP-3", "SUP-4"],
    sharedTerms: ["inventory", "synchronization"],
    clusterExplanation: "The customer reports share delayed inventory synchronization evidence."
  };
  const secondRecommendation = {
    ...structuredClone(recommendation),
    clusterId: secondCluster.id
  };
  let createCalls = 0;
  const createdMarkers = [];
  const { handlers } = makeHarness({
    __analysis: {
      clusters: [structuredClone(cluster), secondCluster],
      developerSummaries: [{
        accountId: "dev-1",
        displayName: "Developer One",
        relatedResolvedIssueKeys: ["ENG-10", "ENG-11"],
        openAssignedIssueCount: 3,
        overdueAssignedIssueCount: 1,
        workloadAsOf: "2026-12-20"
      }],
      recommendations: [structuredClone(recommendation), secondRecommendation]
    },
    async createEngineeringIssue(input) {
      createCalls += 1;
      createdMarkers.push(input.idempotencyMarker);
      const key = "ENG-" + (98 + createCalls);
      return {
        key,
        issueUrl: "https://example.atlassian.net/browse/" + key,
        idempotencyMarker: input.idempotencyMarker,
        reused: false
      };
    },
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues(input) {
      return input.customerIssueKeys.map((customerIssueKey) => ({
        customerIssueKey,
        success: true
      }));
    }
  });

  const analysis = await handlers.getDashboardData(scope, context);
  assert.equal(analysis.clusters.length, 2);
  assert.equal(analysis.recommendations.length, 2);

  const firstPayload = approvalPayload(analysis.analysisId);
  const secondPayload = {
    ...approvalPayload(analysis.analysisId),
    approvedClusters: [{
      clusterId: secondCluster.id,
      assigneeAccountId: "dev-1",
      summary: "Investigate inventory synchronization delays"
    }]
  };

  const first = await handlers.approveRecommendations(firstPayload, context);
  assert.deepEqual(first.created.map((item) => item.clusterId), [cluster.id]);
  assert.equal(first.created[0].status, "completed");
  assert.deepEqual(first.failures, []);
  assert.deepEqual(first.pending, []);

  const second = await handlers.approveRecommendations(secondPayload, context);
  assert.deepEqual(second.created.map((item) => item.clusterId), [secondCluster.id]);
  assert.equal(second.created[0].status, "completed");
  assert.deepEqual(second.failures, []);
  assert.deepEqual(second.pending, []);

  const repeatedSecond = await handlers.approveRecommendations(secondPayload, context);
  assert.equal(repeatedSecond.created.length, 1);
  assert.equal(repeatedSecond.created[0].clusterId, secondCluster.id);
  assert.equal(repeatedSecond.created[0].alreadyProcessed, true);
  assert.equal(repeatedSecond.created[0].issueKey, "ENG-100");
  assert.equal(createCalls, 2);
  assert.equal(new Set(createdMarkers).size, 2);
});


test("inconsistent persisted creation flags always reconcile instead of creating", async () => {
  const cases = [
    ["outcomeUnknown", { outcomeUnknown: true }],
    ["reconciliationRequired", { reconciliationRequired: true }],
    ["duplicate marker code", { code: "jira_duplicate_marker" }]
  ];

  for (const [label, creationPatch] of cases) {
    let createCalls = 0;
    let reconcileCalls = 0;
    const { handlers, approvals } = makeHarness({
      async createEngineeringIssue() {
        createCalls += 1;
        const error = new Error("Definitive Jira create failure.");
        error.code = "jira_create_failed";
        throw error;
      },
      async reconcileEngineeringIssue() {
        reconcileCalls += 1;
        return {
          status: "inconclusive",
          code: "jira_marker_not_visible",
          message: "The issue marker is not visible yet."
        };
      }
    });
    const analysis = await handlers.getDashboardData(scope, context);
    const payload = approvalPayload(analysis.analysisId);
    await handlers.approveRecommendations(payload, context);

    const [operationKey, saved] = [...approvals.entries()][0];
    assert.equal(saved.status, "partial", label);
    approvals.set(operationKey, {
      ...saved,
      status: "partial",
      creation: {
        ...saved.creation,
        status: "failed",
        outcomeUnknown: false,
        reconciliationRequired: false,
        code: "jira_create_failed",
        ...creationPatch
      },
      leaseExpiresAt: 0
    });

    const retry = await handlers.approveRecommendations(payload, context);

    assert.equal(createCalls, 1, label);
    assert.equal(reconcileCalls, 1, label);
    assert.equal(retry.pending[0].creation.status, "needs_reconciliation", label);
    if (label === "reconciliationRequired" || label === "duplicate marker code") {
      assert.equal(retry.pending[0].creation.reconciliationRequired, true, label);
    }
  }
});

test("approval rejects unsupported schema versions before reusing a completed operation", async () => {
  const { handlers, approvals, calls } = makeHarness({
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues(input) {
      return input.customerIssueKeys.map((customerIssueKey) => ({
        customerIssueKey,
        success: true
      }));
    }
  });
  const analysis = await handlers.getDashboardData(scope, context);
  const payload = approvalPayload(analysis.analysisId);
  const first = await handlers.approveRecommendations(payload, context);
  const [operationKey, saved] = [...approvals.entries()][0];
  assert.equal(first.created[0].status, "completed");
  approvals.set(operationKey, { ...saved, schemaVersion: 99 });

  const writesBeforeRetry = calls.filter(([name]) =>
    ["createEngineeringIssue", "assignIssue", "linkCustomerIssues"].includes(name)
  ).length;
  const retry = await handlers.approveRecommendations(payload, context);
  const writesAfterRetry = calls.filter(([name]) =>
    ["createEngineeringIssue", "assignIssue", "linkCustomerIssues"].includes(name)
  ).length;

  assert.equal(retry.created.length, 0);
  assert.equal(retry.failures[0].code, "unsupported_approval_schema_version");
  assert.equal(writesAfterRetry, writesBeforeRetry);
  assert.equal(approvals.get(operationKey).schemaVersion, 99);
});

test("approval rejects unsupported schema versions before reclaiming an expired operation", async () => {
  let createCalls = 0;
  const { handlers, approvals } = makeHarness({
    async createEngineeringIssue() {
      createCalls += 1;
      const error = new Error("Known Jira create failure.");
      error.code = "jira_create_failed";
      throw error;
    }
  });
  const analysis = await handlers.getDashboardData(scope, context);
  const payload = approvalPayload(analysis.analysisId);
  await handlers.approveRecommendations(payload, context);

  const [operationKey, saved] = [...approvals.entries()][0];
  const originalToken = saved.reservationToken;
  approvals.set(operationKey, {
    ...saved,
    schemaVersion: 1,
    status: "partial",
    leaseExpiresAt: 0
  });

  const retry = await handlers.approveRecommendations(payload, context);

  assert.equal(retry.created.length, 0);
  assert.equal(retry.failures[0].code, "unsupported_approval_schema_version");
  assert.equal(approvals.get(operationKey).reservationToken, originalToken);
  assert.equal(createCalls, 1);
});


test("cross-manager pre-creation replay is redacted while the originating manager can recover", async () => {
  const makeAnalysis = (selectedCluster) => ({
    clusters: [structuredClone(selectedCluster)],
    developerSummaries: [{
      accountId: "dev-1",
      displayName: "Developer One",
      relatedResolvedIssueKeys: ["ENG-10", "ENG-11"],
      openAssignedIssueCount: 3,
      overdueAssignedIssueCount: 1,
      workloadAsOf: "2026-12-20"
    }],
    recommendations: [structuredClone(recommendation)]
  });
  const otherManagerCluster = {
    ...structuredClone(cluster),
    customerIssueKeys: ["SUP-9", "SUP-10"],
    title: "Different private customer cluster",
    clusterExplanation: "Private alternative customer evidence."
  };
  let markCreateStarted;
  const createStarted = new Promise((resolve) => { markCreateStarted = resolve; });
  let releaseCreate;
  const createGate = new Promise((resolve) => { releaseCreate = resolve; });
  let createCalls = 0;
  const { handlers, approvals } = makeHarness({
    __analysisSequence: [
      makeAnalysis(cluster),
      makeAnalysis(cluster),
      makeAnalysis(otherManagerCluster)
    ],
    async createEngineeringIssue() {
      createCalls += 1;
      markCreateStarted();
      await createGate;
      return {
        key: "ENG-99",
        issueUrl: "https://example.atlassian.net/browse/ENG-99",
        reused: false
      };
    },
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues(input) {
      return input.customerIssueKeys.map((customerIssueKey) => ({
        customerIssueKey,
        success: true
      }));
    }
  });

  const managerAAnalysis = await handlers.getDashboardData(scope, context);
  const managerBAnalysis = await handlers.getDashboardData(scope, secondManager);
  const managerBChangedAnalysis = await handlers.getDashboardData(scope, secondManager);

  const managerAApproval = handlers.approveRecommendations(
    approvalPayload(managerAAnalysis.analysisId),
    context
  );
  await createStarted;

  const [operationKey, reservation] = [...approvals.entries()][0];
  assert.equal(approvals.size, 1);
  assert.equal(reservation.status, "creating");
  assert.equal(reservation.issueKey, undefined);
  assert.equal(reservation.originatingAccountId, "account-1");
  assert.equal(operationKey.startsWith("efo:approval:"), true);

  // A recovered lease may have a different mutable reservation owner.
  approvals.set(operationKey, {
    ...reservation,
    reservedByAccountId: "account-2"
  });

  const identicalReplay = await handlers.approveRecommendations(
    approvalPayload(managerBAnalysis.analysisId),
    secondManager
  );
  const redacted = {
    created: [{
      clusterId: cluster.id,
      status: "completed",
      alreadyProcessed: true,
      redacted: true
    }],
    failures: [],
    pending: [],
    conflicts: []
  };
  assert.deepEqual(identicalReplay, redacted);

  const sameManagerReplay = await handlers.approveRecommendations(
    approvalPayload(managerAAnalysis.analysisId),
    context
  );
  assert.equal(sameManagerReplay.created.length, 0);
  assert.equal(sameManagerReplay.pending.length, 1);
  assert.equal(sameManagerReplay.pending[0].redacted, undefined);
  assert.equal(sameManagerReplay.pending[0].originalAssigneeAccountId, "dev-1");

  const sameManagerConflict = await handlers.approveRecommendations(
    approvalPayload(managerAAnalysis.analysisId, {
      summary: "Manager A revised the summary",
      assigneeAccountId: "dev-2"
    }),
    context
  );
  assert.equal(sameManagerConflict.conflicts.length, 1);
  assert.equal(sameManagerConflict.conflicts[0].existingIntent.summary, "Investigate recurring export timeouts");
  assert.equal(sameManagerConflict.conflicts[0].existingIntent.assigneeAccountId, "dev-1");

  const crossManagerConflict = await handlers.approveRecommendations(
    approvalPayload(managerBChangedAnalysis.analysisId, {
      summary: "Manager B private summary",
      assigneeAccountId: "dev-2"
    }),
    secondManager
  );
  assert.deepEqual(crossManagerConflict, redacted);

  const privateValues = [
    "Investigate recurring export timeouts",
    "Manager B private summary",
    "dev-1",
    "dev-2",
    "SUP-1",
    "SUP-2",
    "SUP-9",
    "SUP-10",
    "Private alternative customer evidence",
    "Different private customer cluster"
  ];
  for (const value of privateValues) {
    assert.equal(JSON.stringify(identicalReplay).includes(value), false, value);
    assert.equal(JSON.stringify(crossManagerConflict).includes(value), false, value);
  }

  assert.equal(createCalls, 1);
  assert.equal(approvals.size, 1);
  releaseCreate();
  const completed = await managerAApproval;
  assert.equal(completed.created[0].issueKey, "ENG-99");
  assert.equal(approvals.size, 1);
  assert.equal(createCalls, 1);
});

test("visibility checks that throw or return malformed success data fail closed", async () => {
  const failureModes = [
    ["transient network or 5xx error", async () => {
      throw Object.assign(new Error("Temporary Jira read failure"), {
        code: "jira_request_failed",
        status: 503
      });
    }],
    ["malformed visibility response", async () => ({
      visible: true,
      status: 503,
      issueKey: "ENG-OTHER"
    })],
    ["non-plain positive visibility response", async () => Object.assign(
      Object.create({ adapterResponse: true }),
      { visible: true }
    )]
  ];

  for (const [name, visibilityCheck] of failureModes) {
    const { handlers, adapter } = makeHarness({
      async createEngineeringIssue() {
        return {
          key: "ENG-99",
          issueUrl: "https://example.atlassian.net/browse/ENG-99",
          reused: false
        };
      },
      async assignIssue(input) {
        return { ...input, success: true };
      },
      async linkCustomerIssues(input) {
        return input.customerIssueKeys.map((customerIssueKey) => ({
          customerIssueKey,
          success: true
        }));
      }
    });
    const managerAAnalysis = await handlers.getDashboardData(scope, context);
    const managerBAnalysis = await handlers.getDashboardData(scope, secondManager);
    await handlers.approveRecommendations(
      approvalPayload(managerAAnalysis.analysisId),
      context
    );
    adapter.checkEngineeringIssueVisibility = visibilityCheck;

    const replay = await handlers.approveRecommendations(
      approvalPayload(managerBAnalysis.analysisId),
      secondManager
    );
    assert.deepEqual(replay, {
      created: [{
        clusterId: cluster.id,
        status: "completed",
        alreadyProcessed: true,
        redacted: true
      }],
      failures: [],
      pending: [],
      conflicts: []
    }, name);
    const replayJson = JSON.stringify(replay);
    for (const secret of ["ENG-99", "https://example.atlassian.net/browse/ENG-99", "dev-1", "SUP-1", "SUP-2"]) {
      assert.equal(replayJson.includes(secret), false, name + ": " + secret);
    }
  }
});

test("approval retention scheduled runner follows every cursor page", async () => {
  const requests = [];
  const result = await runApprovalRetentionPages(async ({ before, limit, cursor }) => {
    requests.push({ before, limit, cursor: cursor ?? null });
    if (cursor == null) {
      return { examined: 100, compacted: 100, nextCursor: "page-2" };
    }
    if (cursor === "page-2") {
      return { examined: 37, compacted: 37, nextCursor: "page-3" };
    }
    return { examined: 0, compacted: 0, nextCursor: null };
  }, {
    before: "2026-09-22T12:00:00.000Z",
    limit: 100
  });

  assert.deepEqual(requests.map((item) => item.cursor), [null, "page-2", "page-3"]);
  assert.ok(requests.every((item) =>
    item.before === "2026-09-22T12:00:00.000Z" && item.limit === 100
  ));
  assert.deepEqual(result, { examined: 137, compacted: 137 });
});

test("approval retention scheduled runner rejects a repeated cursor", async () => {
  await assert.rejects(
    runApprovalRetentionPages(async ({ cursor }) => ({
      examined: 1,
      compacted: 1,
      nextCursor: cursor ?? "same-page"
    }), {
      before: "2026-09-22T12:00:00.000Z",
      limit: 50
    }),
    /repeated cursor/u
  );
});

test("completed approval replay rechecks issue visibility for the requesting manager", async () => {
  let currentAccountId = "account-1";
  let managerBCanReadIssue = false;
  let createCalls = 0;
  const { handlers, calls } = makeHarness({
    async checkEngineeringIssueVisibility({ issueKey }) {
      calls.push(["checkEngineeringIssueVisibility", { issueKey }]);
      assert.equal(issueKey, "ENG-99");
      return currentAccountId === "account-2" && !managerBCanReadIssue
        ? { visible: false, status: 403 }
        : { visible: true };
    },
    async createEngineeringIssue() {
      createCalls += 1;
      return {
        key: "ENG-99",
        issueUrl: "https://example.atlassian.net/browse/ENG-99",
        reused: false
      };
    },
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues(input) {
      return input.customerIssueKeys.map((customerIssueKey) => ({
        customerIssueKey,
        success: true
      }));
    }
  });

  const managerAAnalysis = await handlers.getDashboardData(scope, context);
  const managerBAnalysis = await handlers.getDashboardData(scope, secondManager);
  await handlers.approveRecommendations(approvalPayload(managerAAnalysis.analysisId), context);

  currentAccountId = "account-2";
  const denied = await handlers.approveRecommendations(
    approvalPayload(managerBAnalysis.analysisId),
    secondManager
  );
  const deniedJson = JSON.stringify(denied);

  assert.equal(denied.created.length, 1);
  assert.deepEqual(denied.created[0], {
    clusterId: cluster.id,
    status: "completed",
    alreadyProcessed: true,
    redacted: true
  });
  assert.deepEqual(denied.pending, []);
  assert.deepEqual(denied.conflicts, []);
  assert.deepEqual(denied.failures, []);
  for (const secret of [
    "ENG-99",
    "https://example.atlassian.net/browse/ENG-99",
    "dev-1",
    "SUP-1",
    "SUP-2"
  ]) {
    assert.equal(deniedJson.includes(secret), false, secret);
  }
  assert.equal(createCalls, 1);

  managerBCanReadIssue = true;
  const authorizedReplay = await handlers.approveRecommendations(
    approvalPayload(managerBAnalysis.analysisId),
    secondManager
  );
  assert.equal(authorizedReplay.created.length, 1);
  assert.equal(authorizedReplay.created[0].issueKey, "ENG-99");
  assert.equal(authorizedReplay.created[0].alreadyProcessed, true);
  assert.equal(createCalls, 1);
  assert.equal(calls.filter(([name]) => name === "checkEngineeringIssueVisibility").length, 2);
});

test("real Jira adapter 403 denies another manager's saved issue replay without leaking details", async () => {
  const jiraRequests = [];
  const visibilityAdapter = createJiraAdapter(async (path, options = {}) => {
    const method = options.method ?? "GET";
    jiraRequests.push({ path, method });
    if (path === "/rest/api/3/issue/ENG-99?fields=key" && method === "GET") {
      return jiraHttpResponse(403, {
        errorMessages: ["Manager B cannot browse ENG-99."]
      });
    }
    throw new Error("Unexpected controlled Jira request: " + method + " " + path);
  }, { retryDelayMs: 0 });

  const { handlers, approvals } = makeHarness({
    async checkEngineeringIssueVisibility(input) {
      return visibilityAdapter.checkEngineeringIssueVisibility(input);
    },
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues(input) {
      return input.customerIssueKeys.map((customerIssueKey) => ({
        customerIssueKey,
        success: true
      }));
    }
  });

  const managerAAnalysis = await handlers.getDashboardData(scope, context);
  const managerBAnalysis = await handlers.getDashboardData(scope, secondManager);
  const first = await handlers.approveRecommendations(
    approvalPayload(managerAAnalysis.analysisId),
    context
  );
  assert.equal(first.created[0].status, "completed");
  assert.equal([...approvals.values()][0].issueKey, "ENG-99");

  const denied = await handlers.approveRecommendations(
    approvalPayload(managerBAnalysis.analysisId),
    secondManager
  );

  assert.deepEqual(denied, {
    created: [{
      clusterId: cluster.id,
      status: "completed",
      alreadyProcessed: true,
      redacted: true
    }],
    failures: [],
    pending: [],
    conflicts: []
  });
  assert.deepEqual(jiraRequests, [{
    path: "/rest/api/3/issue/ENG-99?fields=key",
    method: "GET"
  }]);
  const deniedJson = JSON.stringify(denied);
  for (const secret of [
    "ENG-99",
    "https://example.atlassian.net/browse/ENG-99",
    "dev-1",
    "SUP-1",
    "SUP-2",
    "Investigate recurring export timeouts",
    "Manager B cannot browse ENG-99"
  ]) {
    assert.equal(deniedJson.includes(secret), false, secret);
  }
});

test("claim-loser replay rechecks visibility on the raced issue before returning saved details", async () => {
  let visibilityCalls = 0;
  let createCalls = 0;
  let claimCalls = 0;
  const { handlers, store, approvals } = makeHarness({
    async checkEngineeringIssueVisibility() {
      visibilityCalls += 1;
      return visibilityCalls === 1
        ? { visible: true }
        : { visible: false, status: 403 };
    },
    async createEngineeringIssue() {
      createCalls += 1;
      return {
        key: "ENG-99",
        issueUrl: "https://example.atlassian.net/browse/ENG-99",
        reused: false
      };
    },
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues(input) {
      return input.customerIssueKeys.map((customerIssueKey) => ({
        customerIssueKey,
        success: true
      }));
    }
  });
  const managerAAnalysis = await handlers.getDashboardData(scope, context);
  const managerBAnalysis = await handlers.getDashboardData(scope, secondManager);
  await handlers.approveRecommendations(
    approvalPayload(managerAAnalysis.analysisId),
    context
  );

  const [operationKey, completed] = [...approvals.entries()][0];
  const expired = {
    ...completed,
    status: "partial",
    leaseExpiresAt: 0
  };
  approvals.set(operationKey, expired);
  const racedRecord = {
    ...expired,
    issueKey: "ENG-100",
    issueUrl: "https://example.atlassian.net/browse/ENG-100",
    reservedByAccountId: "account-2"
  };
  store.claimApproval = async () => {
    claimCalls += 1;
    return { claimed: false, record: structuredClone(racedRecord) };
  };

  const replay = await handlers.approveRecommendations(
    approvalPayload(managerBAnalysis.analysisId),
    secondManager
  );

  assert.equal(visibilityCalls, 2);
  assert.equal(claimCalls, 1);
  assert.deepEqual(replay, {
    created: [{
      clusterId: cluster.id,
      status: "completed",
      alreadyProcessed: true,
      redacted: true
    }],
    failures: [],
    pending: [],
    conflicts: []
  });
  const replayJson = JSON.stringify(replay);
  for (const secret of [
    "ENG-99",
    "ENG-100",
    "https://example.atlassian.net/browse/ENG-99",
    "https://example.atlassian.net/browse/ENG-100",
    "dev-1",
    "SUP-1",
    "SUP-2",
    "Investigate recurring export timeouts"
  ]) {
    assert.equal(replayJson.includes(secret), false, secret);
  }
  assert.equal(createCalls, 1);
});

test("another manager cannot take over an expired reservation when issue visibility is denied", async () => {
  let createCalls = 0;
  let assignmentCalls = 0;
  let claimCalls = 0;
  const { handlers, store, approvals, adapter } = makeHarness({
    async createEngineeringIssue() {
      createCalls += 1;
      return {
        key: "ENG-99",
        issueUrl: "https://example.atlassian.net/browse/ENG-99",
        reused: false
      };
    },
    async assignIssue() {
      assignmentCalls += 1;
      throw Object.assign(new Error("Assignment is pending"), {
        code: "jira_assignment_failed"
      });
    },
    async linkCustomerIssues(input) {
      return input.customerIssueKeys.map((customerIssueKey) => ({
        customerIssueKey,
        success: true
      }));
    }
  });
  const managerAAnalysis = await handlers.getDashboardData(scope, context);
  const managerBAnalysis = await handlers.getDashboardData(scope, secondManager);
  const first = await handlers.approveRecommendations(
    approvalPayload(managerAAnalysis.analysisId),
    context
  );
  assert.equal(first.created[0].status, "partial");

  const [operationKey, saved] = [...approvals.entries()][0];
  const expired = {
    ...saved,
    leaseExpiresAt: 0,
    reservedByAccountId: "account-1"
  };
  approvals.set(operationKey, expired);
  const reservationToken = expired.reservationToken;

  const originalClaim = store.claimApproval.bind(store);
  store.claimApproval = async (...args) => {
    claimCalls += 1;
    return originalClaim(...args);
  };
  adapter.checkEngineeringIssueVisibility = async () => ({
    visible: false,
    status: 404
  });

  const denied = await handlers.approveRecommendations(
    approvalPayload(managerBAnalysis.analysisId),
    secondManager
  );

  assert.deepEqual(denied, {
    created: [{
      clusterId: cluster.id,
      status: "completed",
      alreadyProcessed: true,
      redacted: true
    }],
    failures: [],
    pending: [],
    conflicts: []
  });
  assert.equal(claimCalls, 0);
  assert.equal(approvals.get(operationKey).reservationToken, reservationToken);
  assert.equal(approvals.get(operationKey).reservedByAccountId, "account-1");
  assert.equal(createCalls, 1);
  assert.equal(assignmentCalls, 1);
  for (const secret of ["ENG-99", "dev-1", "SUP-1", "SUP-2", "Investigate recurring export timeouts"]) {
    assert.equal(JSON.stringify(denied).includes(secret), false, secret);
  }
});

test("pending and conflict approval replays redact saved issue details when visibility is denied", async () => {
  let currentAccountId = "account-1";
  const { handlers, approvals } = makeHarness({
    async checkEngineeringIssueVisibility() {
      return currentAccountId === "account-2"
        ? { visible: false, status: 404 }
        : { visible: true };
    },
    async createEngineeringIssue() {
      return {
        key: "ENG-99",
        issueUrl: "https://example.atlassian.net/browse/ENG-99",
        reused: false
      };
    },
    async assignIssue() {
      throw Object.assign(new Error("Temporary assignment failure"), {
        code: "jira_assignment_failed"
      });
    },
    async linkCustomerIssues(input) {
      return input.customerIssueKeys.map((customerIssueKey) => ({
        customerIssueKey,
        success: true
      }));
    }
  });

  const managerAAnalysis = await handlers.getDashboardData(scope, context);
  const managerBAnalysis = await handlers.getDashboardData(scope, secondManager);
  await handlers.approveRecommendations(
    approvalPayload(managerAAnalysis.analysisId),
    context
  );

  const [operationKey, saved] = [...approvals.entries()][0];
  assert.equal(saved.issueKey, "ENG-99");
  approvals.set(operationKey, {
    ...saved,
    status: "assigning",
    leaseExpiresAt: Date.parse(saved.updatedAt) + 5 * 60 * 1000
  });

  currentAccountId = "account-2";
  const pendingReplay = await handlers.approveRecommendations(
    approvalPayload(managerBAnalysis.analysisId),
    secondManager
  );
  assert.equal(pendingReplay.created[0].redacted, true);
  assert.equal(pendingReplay.created[0].alreadyProcessed, true);
  assert.deepEqual(pendingReplay.pending, []);
  assert.equal(JSON.stringify(pendingReplay).includes("ENG-99"), false);
  assert.equal(JSON.stringify(pendingReplay).includes("dev-1"), false);

  const conflictReplay = await handlers.approveRecommendations(
    approvalPayload(managerBAnalysis.analysisId, {
      summary: "A different manager summary"
    }),
    secondManager
  );
  assert.equal(conflictReplay.conflicts.length, 0);
  assert.equal(conflictReplay.created[0].redacted, true);
  assert.equal(conflictReplay.created[0].alreadyProcessed, true);
  assert.deepEqual(conflictReplay.pending, []);
  assert.equal(JSON.stringify(conflictReplay).includes("ENG-99"), false);
  assert.equal(JSON.stringify(conflictReplay).includes("dev-1"), false);
});

test("90-day compaction replaces completed details with a durable deduplication tombstone", async () => {
  let createCalls = 0;
  const { handlers, approvals, advanceTime } = makeHarness({
    __store: {
      async compactExpiredApprovals() {
        return { examined: 0, compacted: 0 };
      }
    },
    async createEngineeringIssue() {
      createCalls += 1;
      return {
        key: "ENG-99",
        issueUrl: "https://example.atlassian.net/browse/ENG-99",
        reused: false
      };
    },
    async assignIssue(input) {
      return { ...input, success: true };
    },
    async linkCustomerIssues(input) {
      return input.customerIssueKeys.map((customerIssueKey) => ({
        customerIssueKey,
        success: true
      }));
    }
  });

  const managerAAnalysis = await handlers.getDashboardData(scope, context);
  await handlers.approveRecommendations(
    approvalPayload(managerAAnalysis.analysisId),
    context
  );
  const [operationKey, completed] = [...approvals.entries()][0];
  assert.equal(completed.status, "completed");
  assert.equal(completed.schemaVersion, 2);
  assert.ok(completed.completedAt);

  advanceTime(91 * 24 * 60 * 60 * 1000);
  const managerBAnalysis = await handlers.getDashboardData(scope, secondManager);
  const replay = await handlers.approveRecommendations(
    approvalPayload(managerBAnalysis.analysisId),
    secondManager
  );

  const tombstone = approvals.get(operationKey);
  assert.deepEqual(Object.keys(tombstone).sort(), [
    "completedAt",
    "operationHash",
    "recordType",
    "schemaVersion",
    "status"
  ]);
  assert.equal(tombstone.schemaVersion, 3);
  assert.equal(tombstone.recordType, "deduplication_tombstone");
  assert.equal(tombstone.status, "completed");
  assert.equal(tombstone.operationHash, operationKey.slice("efo:approval:".length));
  assert.equal(tombstone.completedAt, completed.completedAt);
  for (const field of ["cloudId","clusterId","analysisId","reservedByAccountId","intent","issueKey","issueUrl","assignment","links"]) {
    assert.equal(tombstone[field], undefined, field);
  }
  assert.equal(replay.created.length, 1);
  assert.equal(replay.created[0].redacted, true);
  assert.equal(replay.created[0].alreadyProcessed, true);
  assert.deepEqual(replay.pending, []);
  assert.equal(JSON.stringify(replay).includes("ENG-99"), false);
  assert.equal(JSON.stringify(replay).includes("https://example.atlassian.net/browse/ENG-99"), false);
  assert.equal(createCalls, 1);
});

function createDashboardFixtureAdapter({
  duplicateConflict = false,
  linkCustomerToEngineering = true,
  engineeringIssuePresent = true,
  customerIssueCount = 2
} = {}) {
  const makeIssue = (id, key, summary, issuelinks = []) => ({
    id: String(id),
    key,
    fields: {
      project: { key: key.split("-")[0] },
      summary,
      description: {
        type: "doc",
        version: 1,
        content: [{ type: "paragraph", content: [{ type: "text", text: summary }] }]
      },
      status: { statusCategory: { key: "new" } },
      priority: { name: "High" },
      assignee: null,
      labels: ["export"],
      components: [],
      issuelinks,
      resolution: null,
      duedate: null,
      created: "2026-12-01T00:00:00.000Z",
      updated: "2026-12-20T00:00:00.000Z"
    }
  });
  const customerIssues = Array.from({ length: customerIssueCount }, (_, index) => {
    const key = `SUP-${index + 1}`;
    const links = index === 0 && linkCustomerToEngineering
      ? [{
        type: { id: "1", name: "Relates" },
        outwardIssue: { key: "ENG-7", fields: { project: { key: "ENG" } } }
      }]
      : [];
    return makeIssue(index + 1, key, "Export invoice processing timeout", links);
  });
  const duplicate = duplicateConflict
    ? makeIssue("1", "SUP-1", "Unrelated access-control permission failure", [])
    : structuredClone(customerIssues[0]);
  const engineeringIssue = makeIssue("7", "ENG-7", "Export invoice processing timeout", []);
  const requests = [];
  const adapter = createJiraAdapter(async (path, options = {}) => {
    const method = options.method ?? "GET";
    const body = method === "POST" && options.body ? JSON.parse(options.body) : null;
    requests.push({ path, method, body });

    if (path === "/rest/api/3/search/jql" && method === "POST") {
      if (body.jql.includes("project = SUP")) {
        return body.nextPageToken
          ? jiraHttpResponse(200, { issues: [duplicate] })
          : jiraHttpResponse(200, { issues: customerIssues, nextPageToken: "customer-page-2" });
      }
      if (body.jql.includes("resolution IS EMPTY OR resolved >=")) {
        return jiraHttpResponse(200, { issues: engineeringIssuePresent ? [engineeringIssue] : [] });
      }
      if (body.jql.includes("resolution IS NOT EMPTY")) {
        return jiraHttpResponse(200, { issues: [] });
      }
      if (body.jql.includes("statusCategory != Done")) {
        return jiraHttpResponse(200, { issues: [] });
      }
    }
    if (path.startsWith("/rest/api/3/user/assignable/multiProjectSearch")) {
      return jiraHttpResponse(200, []);
    }
    throw new Error("Unexpected controlled Jira request: " + method + " " + path);
  }, { retryDelayMs: 0 });
  return { adapter, requests };
}

test("adapter deduplicates identical issue keys across search pages before analysis", async () => {
  const { adapter, requests } = createDashboardFixtureAdapter();
  let fetchedSource;
  const { handlers } = makeHarness({
    __analyze: analyzeEngineeringFlow,
    async fetchDashboardIssues(input) {
      fetchedSource = await adapter.fetchDashboardIssues(input);
      return fetchedSource;
    }
  });

  const result = await handlers.getDashboardData(scope, context);
  const customerRequests = requests.filter(({ path, method, body }) =>
    path === "/rest/api/3/search/jql" && method === "POST" && body.jql.includes("project = SUP")
  );

  assert.equal(customerRequests.length, 2);
  assert.equal(customerRequests[1].body.nextPageToken, "customer-page-2");
  assert.deepEqual(fetchedSource.customerIssues.map((item) => item.key), ["SUP-1", "SUP-2"]);
  assert.equal(fetchedSource.coverage.customer.fetchedCount, 2);
  assert.deepEqual(fetchedSource.coverage.customer.failedProjectKeys, []);
  assert.equal(result.coverage.analysisComplete, true);
  assert.equal(result.clusters.length, 1);
  assert.equal(result.clusters[0].coverageStatus, "confirmed");
  assert.deepEqual(result.clusters[0].confirmedEngineeringLinks.map((link) => link.issueKey), ["ENG-7"]);
  assert.equal(result.recommendations.length, 0);

  const activeWorkRequest = requests.find(({ path, method, body }) =>
    path === "/rest/api/3/search/jql" && method === "POST" &&
    body.jql.includes("statusCategory != Done")
  );
  assert.deepEqual(activeWorkRequest.body.fields, ["assignee", "status", "resolution", "duedate"]);
  assert.equal(activeWorkRequest.body.fields.includes("description"), false);
  assert.equal(activeWorkRequest.body.fields.includes("issuelinks"), false);
});

test("conflicting duplicate issue keys are excluded and make source coverage incomplete", async () => {
  const { adapter } = createDashboardFixtureAdapter({
    duplicateConflict: true,
    linkCustomerToEngineering: false,
    engineeringIssuePresent: false,
    customerIssueCount: 3
  });
  let fetchedSource;
  const { handlers } = makeHarness({
    __analyze: analyzeEngineeringFlow,
    async fetchDashboardIssues(input) {
      fetchedSource = await adapter.fetchDashboardIssues(input);
      return fetchedSource;
    }
  });

  const result = await handlers.getDashboardData(scope, context);

  assert.deepEqual(fetchedSource.customerIssues.map((item) => item.key), ["SUP-2", "SUP-3"]);
  assert.deepEqual(fetchedSource.coverage.customer.failedProjectKeys, ["SUP"]);
  assert.equal(fetchedSource.coverage.analysisComplete, false);
  assert.ok(fetchedSource.coverage.warnings.some((warning) =>
    /duplicate issue key SUP-1 with conflicting material fields/u.test(warning)
  ));
  assert.equal(result.clusters.length, 1);
  assert.equal(result.clusters[0].coverageStatus, "incomplete");
  assert.equal(result.clusters[0].coverageStatus === "uncovered", false);
  assert.deepEqual(result.recommendations, []);
});

function jiraHttpResponse(status, payload) {
  return {
    status,
    ok: status >= 200 && status < 300,
    statusText: status >= 400 ? "Jira request failed" : "OK",
    headers: { get: () => null },
    async text() {
      return payload == null ? "" : JSON.stringify(payload);
    }
  };
}

test("actual Jira adapter duplicate-marker result is preserved by the resolver without an issue create", async () => {
  const jiraRequests = [];
  let adapterCreateCalls = 0;
  let adapterReconcileCalls = 0;
  let issueCreatePosts = 0;
  const duplicateMatches = [
    { id: "88", key: "ENG-88" },
    { id: "89", key: "ENG-89" }
  ];
  const jiraAdapter = createJiraAdapter(async (path, options = {}) => {
    const method = options.method ?? "GET";
    jiraRequests.push({ path, method });
    if (path === "/rest/api/3/search/jql" && method === "POST") {
      const request = JSON.parse(options.body);
      assert.match(request.jql, /project = ENG/u);
      assert.match(request.jql, /labels = "efo-cluster-abc123"/u);
      return jiraHttpResponse(200, { issues: duplicateMatches });
    }
    if (path === "/rest/api/3/issue" && method === "POST") {
      issueCreatePosts += 1;
      return jiraHttpResponse(201, { id: "90", key: "ENG-90" });
    }
    throw new Error("Unexpected controlled Jira request: " + method + " " + path);
  });

  const { handlers, approvals, advanceTime } = makeHarness({
    async createEngineeringIssue(input) {
      adapterCreateCalls += 1;
      return jiraAdapter.createEngineeringIssue(input);
    },
    async reconcileEngineeringIssue(input) {
      adapterReconcileCalls += 1;
      return jiraAdapter.reconcileEngineeringIssue(input);
    }
  });
  const analysis = await handlers.getDashboardData(scope, context);
  const payload = approvalPayload(analysis.analysisId);

  const first = await handlers.approveRecommendations(payload, context);
  const saved = [...approvals.values()][0];

  assert.equal(adapterCreateCalls, 1);
  assert.equal(adapterReconcileCalls, 0);
  assert.equal(issueCreatePosts, 0);
  assert.equal(saved.status, "needs_reconciliation");
  assert.deepEqual(first.pending[0].creation, {
    status: "needs_reconciliation",
    outcomeUnknown: false,
    reconciliationRequired: true,
    code: "jira_duplicate_marker",
    message: "More than one Jira issue carries the idempotency marker efo-cluster-abc123. Manual duplicate reconciliation is required; no new issue was created."
  });
  assert.equal(first.failures[0].stage, "reconcile");
  assert.equal(first.failures[0].code, "jira_duplicate_marker");

  advanceTime(6 * 60 * 1000);
  const retry = await handlers.approveRecommendations(payload, context);

  assert.equal(adapterCreateCalls, 1);
  assert.equal(adapterReconcileCalls, 1);
  assert.equal(issueCreatePosts, 0);
  assert.equal(jiraRequests.filter(({ path }) => path === "/rest/api/3/search/jql").length, 2);
  assert.equal(retry.pending[0].status, "needs_reconciliation");
  assert.deepEqual(retry.pending[0].creation, {
    status: "needs_reconciliation",
    outcomeUnknown: false,
    reconciliationRequired: true,
    code: "jira_duplicate_marker",
    message: "Multiple Jira issues carry the same idempotency marker. Manual duplicate reconciliation is required."
  });
  assert.equal(retry.failures[0].stage, "reconcile");
  assert.equal(retry.failures[0].code, "jira_duplicate_marker");
});

test("actual Jira adapter ambiguous 5xx create result is preserved by the resolver without a second create", async () => {
  const jiraRequests = [];
  let adapterCreateCalls = 0;
  let adapterReconcileCalls = 0;
  let issueCreatePosts = 0;
  const jiraAdapter = createJiraAdapter(async (path, options = {}) => {
    const method = options.method ?? "GET";
    jiraRequests.push({ path, method });
    if (path === "/rest/api/3/search/jql" && method === "POST") {
      const request = JSON.parse(options.body);
      assert.match(request.jql, /project = ENG/u);
      assert.match(request.jql, /labels = "efo-cluster-abc123"/u);
      return jiraHttpResponse(200, { issues: [] });
    }
    if (path === "/rest/api/3/issue" && method === "POST") {
      issueCreatePosts += 1;
      return jiraHttpResponse(503, {
        errorMessages: ["Jira gateway returned 503 after accepting the create request."]
      });
    }
    throw new Error("Unexpected controlled Jira request: " + method + " " + path);
  });

  const { handlers, approvals, advanceTime } = makeHarness({
    async createEngineeringIssue(input) {
      adapterCreateCalls += 1;
      return jiraAdapter.createEngineeringIssue(input);
    },
    async reconcileEngineeringIssue(input) {
      adapterReconcileCalls += 1;
      return jiraAdapter.reconcileEngineeringIssue(input);
    }
  });
  const analysis = await handlers.getDashboardData(scope, context);
  const payload = approvalPayload(analysis.analysisId);

  const first = await handlers.approveRecommendations(payload, context);
  const saved = [...approvals.values()][0];

  assert.equal(adapterCreateCalls, 1);
  assert.equal(adapterReconcileCalls, 0);
  assert.equal(issueCreatePosts, 1);
  assert.equal(saved.status, "needs_reconciliation");
  assert.deepEqual(first.pending[0].creation, {
    status: "needs_reconciliation",
    outcomeUnknown: true,
    reconciliationRequired: false,
    code: "jira_service_error",
    message: "Jira gateway returned 503 after accepting the create request."
  });
  assert.equal(first.failures[0].stage, "reconcile");

  advanceTime(6 * 60 * 1000);
  const retry = await handlers.approveRecommendations(payload, context);

  assert.equal(adapterCreateCalls, 1);
  assert.equal(adapterReconcileCalls, 1);
  assert.equal(issueCreatePosts, 1);
  assert.equal(jiraRequests.filter(({ path }) => path === "/rest/api/3/search/jql").length, 2);
  assert.equal(retry.pending[0].status, "needs_reconciliation");
  assert.deepEqual(retry.pending[0].creation, {
    status: "needs_reconciliation",
    outcomeUnknown: true,
    reconciliationRequired: false,
    code: "jira_marker_not_visible",
    message: "No issue with the marker is visible yet. Jira JQL search is eventually consistent; an empty search does not prove that the original create failed. No new issue was created."
  });
  assert.equal(retry.failures[0].stage, "reconcile");
});


test("actual Jira adapter completes a manager-approved write after assignment and link retries", async () => {
  const jiraRequests = [];
  const successfulLinks = new Set();
  const linkWriteAttempts = [];
  let issueCreatePosts = 0;
  let assignmentAttempts = 0;
  let failSecondLinkOnce = true;

  const jiraAdapter = createJiraAdapter(async (path, options = {}) => {
    const method = options.method ?? "GET";
    const body = options.body ? JSON.parse(options.body) : null;
    jiraRequests.push({ path, method, body });

    if (path === "/rest/api/3/search/jql" && method === "POST") {
      assert.match(body.jql, /project = ENG/u);
      assert.match(body.jql, /labels = "efo-cluster-abc123"/u);
      return jiraHttpResponse(200, { issues: [] });
    }

    if (path === "/rest/api/3/issue" && method === "POST") {
      issueCreatePosts += 1;
      assert.deepEqual(body.fields.project, { key: "ENG" });
      assert.deepEqual(body.fields.issuetype, { id: "100" });
      assert.equal(body.fields.summary, "Investigate recurring export timeouts");
      assert.deepEqual(body.fields.labels, ["efo-cluster-abc123"]);
      const descriptionText = body.fields.description.content
        .map((block) => block.content?.[0]?.text ?? "")
        .join("\n");
      assert.match(descriptionText, /Manager-selected final owner: Developer One \(dev-1\)/u);
      return jiraHttpResponse(201, {
        id: "99",
        key: "ENG-99",
        self: "https://example.atlassian.net/rest/api/3/issue/ENG-99"
      });
    }

    if (path === "/rest/api/3/issue/ENG-99/assignee" && method === "PUT") {
      assignmentAttempts += 1;
      assert.deepEqual(body, { accountId: "dev-1" });
      return assignmentAttempts === 1
        ? jiraHttpResponse(403, { errorMessages: ["Assign permission denied once."] })
        : jiraHttpResponse(204, null);
    }

    if (path === "/rest/api/3/issue/ENG-99?fields=issuelinks" && method === "GET") {
      return jiraHttpResponse(200, {
        key: "ENG-99",
        fields: {
          issuelinks: [...successfulLinks].map((customerIssueKey) => ({
            type: { id: "100", name: "Blocks" },
            outwardIssue: { key: "ENG-99" },
            inwardIssue: { key: customerIssueKey }
          }))
        }
      });
    }

    if (path === "/rest/api/3/issueLinkType" && method === "GET") {
      return jiraHttpResponse(200, {
        issueLinkTypes: [{
          id: "100",
          name: "Blocks",
          inward: "is blocked by",
          outward: "blocks"
        }]
      });
    }

    if (path === "/rest/api/3/issueLink" && method === "POST") {
      assert.deepEqual(body.type, { name: "Blocks" });
      assert.deepEqual(body.outwardIssue, { key: "ENG-99" });
      const customerIssueKey = body.inwardIssue.key;
      assert.ok(["SUP-1", "SUP-2"].includes(customerIssueKey));
      linkWriteAttempts.push(customerIssueKey);

      if (customerIssueKey === "SUP-2" && failSecondLinkOnce) {
        failSecondLinkOnce = false;
        return jiraHttpResponse(403, { errorMessages: ["Link permission denied once."] });
      }

      successfulLinks.add(customerIssueKey);
      return jiraHttpResponse(201, null);
    }

    if (path === "/rest/api/3/issue/ENG-99?fields=key" && method === "GET") {
      return jiraHttpResponse(200, { key: "ENG-99" });
    }

    throw new Error("Unexpected controlled Jira request: " + method + " " + path);
  }, { retryDelayMs: 0 });

  const { handlers, approvals } = makeHarness({
    async createEngineeringIssue(input) {
      return jiraAdapter.createEngineeringIssue(input);
    },
    async checkEngineeringIssueVisibility(input) {
      return jiraAdapter.checkEngineeringIssueVisibility(input);
    },
    async assignIssue(input) {
      return jiraAdapter.assignIssue(input);
    },
    async listIssueLinkTypes(input) {
      return jiraAdapter.listIssueLinkTypes(input);
    },
    async linkCustomerIssues(input) {
      return jiraAdapter.linkCustomerIssues(input);
    }
  });

  const analysis = await handlers.getDashboardData(scope, context);
  const payload = approvalPayload(analysis.analysisId);
  payload.linkTypeName = "blocks";

  const first = await handlers.approveRecommendations(payload, context);

  assert.equal(first.created.length, 1);
  assert.equal(first.created[0].issueKey, "ENG-99");
  assert.equal(first.created[0].creation.status, "succeeded");
  assert.equal(first.created[0].assignment.success, false);
  assert.deepEqual(first.created[0].linkedCustomerIssueKeys, ["SUP-1"]);
  assert.equal(first.created[0].failedCustomerIssueLinks.length, 1);
  assert.deepEqual(first.failures.map((failure) => failure.stage), ["assign", "link"]);
  assert.equal([...approvals.values()][0].status, "partial");
  assert.equal([...approvals.values()][0].issueKey, "ENG-99");

  const recovered = await handlers.approveRecommendations(payload, context);

  assert.equal(recovered.created.length, 1);
  assert.equal(recovered.created[0].issueKey, "ENG-99");
  assert.equal(recovered.created[0].assignment.success, true);
  assert.equal(recovered.created[0].status, "completed");
  assert.deepEqual(recovered.created[0].linkedCustomerIssueKeys, ["SUP-1", "SUP-2"]);
  assert.deepEqual(recovered.created[0].failedCustomerIssueLinks, []);
  assert.deepEqual(recovered.failures, []);
  assert.equal([...approvals.values()][0].status, "completed");

  assert.equal(issueCreatePosts, 1, "a retry must not create a second engineering issue");
  assert.equal(assignmentAttempts, 2, "assignment should fail once and then succeed");
  assert.deepEqual(
    linkWriteAttempts,
    ["SUP-1", "SUP-2", "SUP-2"],
    "the exact-direction SUP-1 link must be skipped on retry while only failed SUP-2 is retried"
  );
  assert.equal(
    jiraRequests.filter(({ path, method }) =>
      path === "/rest/api/3/issueLinkType" && method === "GET"
    ).length,
    4,
    "approval metadata validation and adapter link resolution must both use Jira's real Blocks metadata on the initial call and recovery"
  );
  assert.equal(
    jiraRequests.filter(({ path, method }) => path === "/rest/api/3/issue" && method === "POST").length,
    1
  );
  assert.equal(
    jiraRequests.filter(({ path, method }) => path === "/rest/api/3/search/jql" && method === "POST").length,
    1,
    "marker lookup should occur only during the original create"
  );
  assert.equal(
    jiraRequests.filter(({ path, method }) =>
      path === "/rest/api/3/issue/ENG-99?fields=key" && method === "GET"
    ).length,
    2,
    "saved-issue recovery must recheck current-user visibility before and after the conditional recovery claim"
  );
});
