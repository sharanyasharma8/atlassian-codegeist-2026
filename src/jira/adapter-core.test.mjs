import assert from "node:assert/strict";
import { test } from "node:test";
import { createJiraAdapter } from "./adapter-core.mjs";

function response(status, body, headers = {}) {
  const text = body === null ? "" : JSON.stringify(body);
  return {
    status,
    statusText: status >= 400 ? "Request failed" : "OK",
    ok: status >= 200 && status < 300,
    headers: { get: (name) => headers[name] ?? headers[name.toLowerCase()] ?? null },
    json: async () => body,
    text: async () => text
  };
}

function issue(id, key, fields = {}) {
  return {
    id: String(id),
    key,
    fields: {
      project: { key: key.split("-")[0] },
      summary: `Summary ${key}`,
      description: {
        type: "doc",
        version: 1,
        content: [{ type: "paragraph", content: [{ type: "text", text: `Description ${key}` }] }]
      },
      status: { statusCategory: { key: "new" } },
      priority: { name: "High" },
      assignee: null,
      labels: ["billing"],
      components: [{ id: "2", name: "Payments" }],
      issuelinks: [],
      resolution: null,
      duedate: null,
      ...fields
    }
  };
}

function makeClient(handler) {
  const calls = [];
  const adapter = createJiraAdapter(async (path, options = {}) => {
    calls.push({ path, options });
    return handler(path, options, calls.length);
  }, { retryDelayMs: 0 });
  return { adapter, calls };
}

test("fetchDashboardIssues paginates with nextPageToken and normalizes ADF and fields", async () => {
  const first = issue("1", "SUP-1", {
    description: {
      type: "doc",
      version: 1,
      content: [
        { type: "paragraph", content: [{ type: "text", text: "First line" }] },
        { type: "paragraph", content: [{ type: "text", text: "Second line" }] }
      ],
      issuelinks: [{
        type: { name: "Relates" },
        outwardIssue: { key: "ENG-8", fields: { project: { key: "ENG" } } }
      }]
    }
  });
  first.fields.issuelinks = [{
    type: { name: "Relates" },
    outwardIssue: { key: "ENG-8", fields: { project: { key: "ENG" } } }
  }, {
    type: { name: "Relates" },
    inwardIssue: { key: "OTHER-3", fields: { project: { key: "OTHER" } } }
  }];

  const { adapter, calls } = makeClient((path, options) => {
    if (path.includes("/search/jql")) {
      const body = JSON.parse(options.body);
      if (body.jql.includes("project = SUP")) {
        return body.nextPageToken
          ? response(200, { issues: [issue("2", "SUP-2")] })
          : response(200, { issues: [first], nextPageToken: "page-2" });
      }
      return response(200, { issues: [] });
    }
    if (path.includes("/changelog/bulkfetch")) return response(200, { issueChangeLogs: [] });
    if (path.includes("multiProjectSearch")) return response(200, []);
    throw new Error(`Unexpected path ${path}`);
  });

  const result = await adapter.fetchDashboardIssues({
    customerProjectKeys: ["SUP"],
    engineeringProjectKeys: ["ENG"],
    targetProjectKey: "ENG",
    lookbackDays: 90
  });

  assert.equal(result.customerIssues.length, 2);
  assert.equal(result.customerIssues[0].description, "First line\nSecond line");
  assert.deepEqual(result.customerIssues[0].issueLinks, [{ issueKey: "ENG-8", linkType: "Relates" }]);
  assert.deepEqual(result.customerIssues[0].labels, ["billing"]);
  assert.deepEqual(result.customerIssues[0].components, [{ id: "2", name: "Payments" }]);
  assert.equal(result.coverage.analysisComplete, true);
  const customerCalls = calls.filter((call) => call.path.includes("/search/jql") && JSON.parse(call.options.body).jql.includes("project = SUP"));
  assert.equal(customerCalls.length, 2);
  assert.equal(JSON.parse(customerCalls[1].options.body).nextPageToken, "page-2");
});

test("fetchDashboardIssues reports project failures and retrieval caps as incomplete", async () => {
  const { adapter } = makeClient((path, options) => {
    if (path.includes("/search/jql")) {
      const jql = JSON.parse(options.body).jql;
      if (jql.includes("project = SUP")) return response(403, { errorMessages: ["Browse permission missing"] });
      if (jql.includes("project = ENG")) return response(200, {
        issues: Array.from({ length: 50 }, (_, index) => issue(index + 1, `ENG-${index + 1}`)),
        nextPageToken: "more"
      });
    }
    if (path.includes("multiProjectSearch")) return response(200, []);
    throw new Error(`Unexpected path ${path}`);
  });

  const result = await adapter.fetchDashboardIssues({
    customerProjectKeys: ["SUP"],
    engineeringProjectKeys: ["ENG"],
    targetProjectKey: "ENG",
    lookbackDays: 90
  });

  assert.equal(result.coverage.analysisComplete, false);
  assert.deepEqual(result.coverage.customer.failedProjectKeys, ["SUP"]);
  assert.equal(result.coverage.engineering.truncated, true);
  assert.ok(result.coverage.warnings.some((warning) => warning.includes("Browse permission missing")));
});

test("assignment history includes only assignee field transitions and changed account IDs", async () => {
  const historical = issue("30", "ENG-30", {
    status: { statusCategory: { key: "done" } },
    resolution: { name: "Done" },
    created: "2026-01-01T00:00:00.000Z"
  });
  const { adapter } = makeClient((path, options) => {
    if (path.includes("/search/jql")) {
      const jql = JSON.parse(options.body).jql;
      if (jql.includes("resolution IS NOT EMPTY")) return response(200, { issues: [historical] });
      return response(200, { issues: [] });
    }
    if (path.includes("/changelog/bulkfetch")) return response(200, {
      issueChangeLogs: [{
        issueId: "30",
        changeHistories: [{
          created: "2026-05-01T10:00:00.000+0000",
          author: { accountId: "admin" },
          items: [
            { field: "assignee", from: null, to: "dev-a" },
            { field: "status", from: "1", to: "3" }
          ]
        }, {
          created: "2026-05-04T10:00:00.000+0000",
          items: [{ field: "assignee", from: "dev-a", to: "dev-b" }]
        }]
      }]
    });
    if (path.includes("multiProjectSearch")) return response(200, [
      { accountId: "dev-a", displayName: "Developer A", active: true },
      { accountId: "dev-b", displayName: "Developer B", active: true },
      { accountId: "inactive", displayName: "Inactive", active: false }
    ]);
    throw new Error(`Unexpected path ${path}`);
  });

  const result = await adapter.fetchDashboardIssues({
    customerProjectKeys: ["SUP"],
    engineeringProjectKeys: ["ENG"],
    targetProjectKey: "ENG",
    lookbackDays: 90
  });

  assert.deepEqual(result.historicalIssues[0].assignedAccountIds, ["dev-a", "dev-b"]);
  assert.equal(result.historicalIssues[0].assignmentHistory.length, 3);
  assert.deepEqual(result.developers, [
    { accountId: "dev-a", displayName: "Developer A" },
    { accountId: "dev-b", displayName: "Developer B" }
  ]);
  assert.equal(result.coverage.history.truncated, false);
});

test("listProjects and assignable-user lookup use current-user search resources", async () => {
  const { adapter, calls } = makeClient((path) => {
    if (path.includes("/project/search")) return response(200, {
      values: [{ id: 100, key: "ENG", name: "Engineering", projectTypeKey: "software" }]
    });
    if (path.includes("multiProjectSearch")) return response(200, [
      { accountId: "dev-1", displayName: "Developer One", active: true },
      { accountId: "dev-2", displayName: "Inactive", active: false }
    ]);
    if (path.includes("/createmeta/ENG/issuetypes")) return response(200, {
      values: [
        { id: "10020", name: "Bug", description: "A defect", subtask: false },
        { id: "10021", name: "Sub-task", subtask: true }
      ],
      startAt: 0,
      maxResults: 50,
      total: 2
    });
    throw new Error(`Unexpected path ${path}`);
  });

  assert.deepEqual(await adapter.listProjects({ query: "Eng" }), {
    projects: [{ id: "100", key: "ENG", name: "Engineering", projectTypeKey: "software" }]
  });
  assert.deepEqual(await adapter.listAssignableUsers({ projectKey: "ENG" }), {
    users: [{ accountId: "dev-1", displayName: "Developer One", active: true }],
    truncated: false,
    warnings: []
  });
  assert.deepEqual(await adapter.listIssueTypes({ projectKey: "ENG" }), {
    issueTypes: [{ id: "10020", name: "Bug", description: "A defect" }],
    truncated: false,
    warnings: []
  });
  assert.ok(calls[0].path.includes("query=Eng"));
  assert.ok(calls[1].path.includes("projectKeys=ENG"));
});

test("createEngineeringIssue checks marker before create and reports assignment failure without losing issue", async () => {
  const { adapter, calls } = makeClient((path, options) => {
    if (path.includes("/search/jql")) return response(200, { issues: [] });
    if (path === "/rest/api/3/issue") return response(201, {
      id: "99",
      key: "ENG-99",
      self: "https://example.atlassian.net/rest/api/3/issue/ENG-99"
    });
    if (path.endsWith("/assignee")) return response(403, { errorMessages: ["Assign permission missing"] });
    throw new Error(`Unexpected path ${path}`);
  });

  const result = await adapter.createEngineeringIssue({
    projectKey: "ENG",
    issueTypeId: "10020",
    summary: "Investigate recurring issue",
    description: { type: "doc", version: 1, content: [] },
    assigneeAccountId: "dev-a",
    idempotencyMarker: "cluster-123"
  });

  assert.equal(result.key, "ENG-99");
  assert.equal(result.issueUrl, "https://example.atlassian.net/browse/ENG-99");
  assert.equal(result.assignment.success, false);
  assert.equal(result.assignment.code, "jira_permission_denied");
  assert.equal(calls.filter((call) => call.path === "/rest/api/3/issue").length, 1);
  const createPayload = JSON.parse(calls.find((call) => call.path === "/rest/api/3/issue").options.body);
  assert.deepEqual(createPayload.fields.labels, ["efo-cluster-123"]);
});

test("createEngineeringIssue reuses an existing marker issue and does not create a duplicate", async () => {
  const { adapter, calls } = makeClient((path) => {
    if (path.includes("/search/jql")) return response(200, {
      issues: [{ id: "88", key: "ENG-88", self: "https://example.atlassian.net/rest/api/3/issue/ENG-88" }]
    });
    if (path.endsWith("/assignee")) return response(204, null);
    throw new Error(`Unexpected path ${path}`);
  });

  const result = await adapter.createEngineeringIssue({
    projectKey: "ENG",
    issueTypeId: "10020",
    summary: "Investigate recurring issue",
    description: { type: "doc", version: 1, content: [] },
    assigneeAccountId: "dev-a",
    idempotencyMarker: "cluster-123"
  });

  assert.equal(result.key, "ENG-88");
  assert.equal(result.reused, true);
  assert.equal(result.assignment.success, true);
  assert.equal(calls.filter((call) => call.path === "/rest/api/3/issue").length, 0);
});

test("linkCustomerIssues resolves relationship labels and preserves per-issue failures", async () => {
  const { adapter, calls } = makeClient((path, options) => {
    if (path.startsWith("/rest/api/3/issue/ENG-5?fields=issuelinks")) return response(200, {
      fields: { issuelinks: [] }
    });
    if (path === "/rest/api/3/issueLinkType") return response(200, {
      issueLinkTypes: [{ id: "1", name: "Relates", inward: "relates to", outward: "relates to" }]
    });
    if (path === "/rest/api/3/issueLink") {
      const body = JSON.parse(options.body);
      if (body.inwardIssue.key === "SUP-2") return response(403, { errorMessages: ["Link permission missing"] });
      return response(201, null);
    }
    throw new Error(`Unexpected path ${path}`);
  });

  const result = await adapter.linkCustomerIssues({
    engineeringIssueKey: "ENG-5",
    customerIssueKeys: ["SUP-1", "SUP-2"],
    linkTypeName: "relates to"
  });

  assert.deepEqual(result.map((item) => item.success), [true, false]);
  assert.equal(result[1].code, "jira_permission_denied");
  const payload = JSON.parse(calls.find((call) => call.path === "/rest/api/3/issueLink").options.body);
  assert.equal(payload.type.name, "Relates");
  assert.equal(payload.outwardIssue.key, "ENG-5");
});

test("linkCustomerIssues skips relationships that already exist on retry", async () => {
  const { adapter, calls } = makeClient((path) => {
    if (path.startsWith("/rest/api/3/issue/ENG-5?fields=issuelinks")) {
      return response(200, {
        fields: {
          issuelinks: [{
            type: { id: "1", name: "Relates" },
            outwardIssue: { key: "SUP-1" },
            inwardIssue: { key: "ENG-5" }
          }]
        }
      });
    }
    if (path === "/rest/api/3/issueLinkType") return response(200, {
      issueLinkTypes: [{ id: "1", name: "Relates", inward: "relates to", outward: "relates to" }]
    });
    throw new Error(`Unexpected write for existing link: ${path}`);
  });

  const result = await adapter.linkCustomerIssues({
    engineeringIssueKey: "ENG-5",
    customerIssueKeys: ["SUP-1"],
    linkTypeName: "relates to"
  });

  assert.deepEqual(result, [{
    customerIssueKey: "SUP-1",
    success: true,
    alreadyLinked: true
  }]);
  assert.equal(calls.filter((call) => call.path === "/rest/api/3/issueLink").length, 0);
});

test("429 failures expose retry-after and are not retried for writes", async () => {
  const { adapter, calls } = makeClient((path) => {
    if (path.startsWith("/rest/api/3/issue/ENG-5?fields=issuelinks")) return response(200, {
      fields: { issuelinks: [] }
    });
    if (path === "/rest/api/3/issueLinkType") return response(429, { errorMessages: ["Slow down"] }, { "Retry-After": "5" });
    throw new Error(`Unexpected path ${path}`);
  });

  await assert.rejects(adapter.listIssueLinkTypes(), (error) => {
    assert.equal(error.code, "jira_rate_limited");
    assert.equal(error.retryAfterSeconds, 5);
    return true;
  });
  assert.equal(calls.length, 1);
});

test("malformed search responses fail instead of becoming empty project results", async () => {
  const { adapter } = makeClient((path) => {
    if (path.includes("/search/jql")) return response(200, { values: [] });
    throw new Error(`Unexpected path ${path}`);
  });

  const result = await adapter.fetchDashboardIssues({
    customerProjectKeys: ["SUP"],
    engineeringProjectKeys: ["ENG"],
    targetProjectKey: "ENG",
    lookbackDays: 90
  });

  assert.equal(result.coverage.analysisComplete, false);
  assert.deepEqual(result.coverage.customer.failedProjectKeys, ["SUP"]);
  assert.deepEqual(result.coverage.engineering.failedProjectKeys, ["ENG"]);
  assert.ok(result.coverage.warnings.some((warning) => /invalid response/u.test(warning)));
});

test("multiple issues with the same idempotency marker stop duplicate creation", async () => {
  const { adapter, calls } = makeClient((path) => {
    if (path.includes("/search/jql")) return response(200, {
      issues: [
        { id: "88", key: "ENG-88" },
        { id: "89", key: "ENG-89" }
      ]
    });
    throw new Error(`Unexpected path ${path}`);
  });

  await assert.rejects(adapter.createEngineeringIssue({
    projectKey: "ENG",
    issueTypeId: "10020",
    summary: "Investigate recurring issue",
    description: { type: "doc", version: 1, content: [] },
    assigneeAccountId: "dev-a",
    idempotencyMarker: "cluster-123"
  }), /More than one Jira issue carries the idempotency marker/u);

  assert.equal(calls.filter((call) => call.path === "/rest/api/3/issue").length, 0);
});