import assert from "node:assert/strict";
import test from "node:test";

import { createResolverHandlers } from "./core.mjs";

const context = { accountId: "account-1", cloudId: "site-1" };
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
  relatedHistoricalIssueKeys: ["ENG-10"],
  evidenceStatus: "supported",
  explanation: "Developer One previously worked on a related resolved issue."
};

function makeHarness(overrides = {}) {
  const records = new Map();
  const calls = [];
  const store = {
    async get(key) { return records.get(key) ?? null; },
    async set(key, value) { records.set(key, structuredClone(value)); }
  };
  const adapter = {
    async listProjects(input) {
      calls.push(["listProjects", input]);
      return { projects: [{ id: "1", key: "SUP", name: "Support" }] };
    },
    async listAssignableUsers(input) {
      calls.push(["listAssignableUsers", input]);
      return { users: [{ accountId: "dev-1", displayName: "Developer One", active: true }], truncated: false, warnings: [] };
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
        key: "ENG-99",
        issueUrl: "https://example.atlassian.net/browse/ENG-99",
        idempotencyMarker: "efo-cluster-abc123",
        assignment: {
          success: false,
          code: "jira_assignment_failed",
          message: "Assignment permission missing"
        }
      };
    },
    async linkCustomerIssues(input) {
      calls.push(["linkCustomerIssues", input]);
      return [
        { customerIssueKey: "SUP-1", success: true },
        { customerIssueKey: "SUP-2", success: false, code: "jira_link_failed", message: "Link permission missing" }
      ];
    },
    ...overrides
  };
  const handlers = createResolverHandlers({
    adapter,
    store,
    createId: () => "analysis-123",
    now: () => Date.parse("2026-12-20T12:00:00.000Z"),
    analyze: () => ({
      clusters: [structuredClone(cluster)],
      developerSummaries: [{
        accountId: "dev-1",
        displayName: "Developer One",
        relatedResolvedIssueKeys: ["ENG-10"],
        openAssignedIssueCount: 3,
        overdueAssignedIssueCount: 1,
        workloadAsOf: "2026-12-20"
      }],
      recommendations: [structuredClone(recommendation)]
    })
  });
  return { handlers, adapter, store, records, calls };
}

test("dashboard returns analysis and stores a user/site-scoped snapshot", async () => {
  const { handlers, records, calls } = makeHarness();
  const result = await handlers.getDashboardData(scope, context);

  assert.equal(result.analysisId, "analysis-123");
  assert.equal(result.coverage.analysisComplete, true);
  assert.equal(result.clusters[0].coverageStatus, "uncovered");
  assert.equal(result.recommendations.length, 1);
  assert.ok([...records.keys()].some((key) => key.includes("site-1") && key.includes("account-1")));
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
  assert.match(result.clusters[0].coverageExplanation, /retrieval was incomplete/);
});

test("project creation metadata joins project issue types and site link types", async () => {
  const { handlers } = makeHarness();
  const result = await handlers.getProjectCreationMetadata({ projectKey: "ENG" });

  assert.deepEqual(result.issueTypes.map((item) => item.id), ["100"]);
  assert.equal(result.linkTypes[0].name, "Relates");
});

test("approval preserves a created issue and reports separate assignment and link failures", async () => {
  const { handlers, records, calls } = makeHarness();
  const analysis = await handlers.getDashboardData(scope, context);
  const result = await handlers.approveRecommendations({
    analysisId: analysis.analysisId,
    targetProjectKey: "ENG",
    issueTypeId: "100",
    linkTypeName: "relates to",
    approvedClusters: [{
      clusterId: cluster.id,
      assigneeAccountId: "dev-1",
      summary: "Investigate recurring export timeouts"
    }]
  }, context);

  assert.equal(result.created.length, 1);
  assert.equal(result.created[0].issueKey, "ENG-99");
  assert.deepEqual(result.created[0].linkedCustomerIssueKeys, ["SUP-1"]);
  assert.equal(result.created[0].failedCustomerIssueLinks.length, 1);
  assert.deepEqual(result.failures.map((item) => item.stage), ["assign", "link"]);
  const createCall = calls.find(([name]) => name === "createEngineeringIssue")[1];
  assert.equal(createCall.idempotencyMarker, cluster.id);
  assert.equal(createCall.description.type, "doc");
  assert.ok([...records.values()].some((value) => value.issueKey === "ENG-99"));
});

test("approval rejects snapshots from another Jira account", async () => {
  const { handlers } = makeHarness();
  const analysis = await handlers.getDashboardData(scope, context);
  await assert.rejects(
    () => handlers.approveRecommendations({
      analysisId: analysis.analysisId,
      targetProjectKey: "ENG",
      issueTypeId: "100",
      linkTypeName: "relates to",
      approvedClusters: [{
        clusterId: cluster.id,
        assigneeAccountId: "dev-1",
        summary: "Investigate export timeouts"
      }]
    }, { accountId: "someone-else", cloudId: "site-1" }),
    /not found/
  );
});

test("approval rejects an owner not present in the current assignable-user list", async () => {
  const { handlers } = makeHarness();
  const analysis = await handlers.getDashboardData(scope, context);
  const result = await handlers.approveRecommendations({
    analysisId: analysis.analysisId,
    targetProjectKey: "ENG",
    issueTypeId: "100",
    linkTypeName: "relates to",
    approvedClusters: [{
      clusterId: cluster.id,
      assigneeAccountId: "dev-outside-project",
      summary: "Investigate export timeouts"
    }]
  }, context);
  assert.equal(result.created.length, 0);
  assert.equal(result.failures[0].code, "assignee_not_assignable");
});

