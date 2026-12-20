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
  const assignableUsers = await adapter.listAssignableUsers({ projectKey: "ENG" });
  assert.deepEqual(assignableUsers.users, [
    { accountId: "dev-1", displayName: "Developer One", active: true }
  ]);
  assert.equal(assignableUsers.truncated, false);
  assert.ok(assignableUsers.warnings.some((warning) => /first 1000 directory users/u.test(warning)));
  assert.deepEqual(await adapter.listIssueTypes({ projectKey: "ENG" }), {
    issueTypes: [{ id: "10020", name: "Bug", description: "A defect" }],
    truncated: false,
    warnings: []
  });
  assert.ok(calls[0].path.includes("query=Eng"));
  assert.ok(calls[1].path.includes("projectKeys=ENG"));
});

test("createEngineeringIssue persists the issue before the resolver attempts assignment", async () => {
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
  assert.equal(result.assignment, undefined);
  assert.equal(calls.some((call) => call.path.endsWith("/assignee")), false);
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
  assert.equal(result.assignment, undefined);
  assert.equal(calls.some((call) => call.path.endsWith("/assignee")), false);
  assert.equal(calls.filter((call) => call.path === "/rest/api/3/issue").length, 0);
});

test("findEngineeringIssueByMarker is read-only and distinguishes no match", async () => {
  const { adapter, calls } = makeClient((path) => {
    if (path.includes("/search/jql")) return response(200, { issues: [] });
    throw new Error(`Unexpected path ${path}`);
  });

  const result = await adapter.findEngineeringIssueByMarker({
    projectKey: "ENG",
    idempotencyMarker: "cluster-123"
  });

  assert.deepEqual(result, {
    status: "not_found",
    idempotencyMarker: "efo-cluster-123"
  });
  assert.equal(calls.length, 1);
  assert.equal(calls.some((call) => call.path === "/rest/api/3/issue"), false);
  const search = JSON.parse(calls[0].options.body);
  assert.match(search.jql, /project = ENG AND labels = "efo-cluster-123"/u);
  assert.equal(search.maxResults, 2);
});

test("findEngineeringIssueByMarker stops when more than one marker match exists", async () => {
  const { adapter, calls } = makeClient((path) => {
    if (path.includes("/search/jql")) return response(200, {
      issues: [
        { id: "88", key: "ENG-88" },
        { id: "89", key: "ENG-89" }
      ]
    });
    throw new Error(`Unexpected path ${path}`);
  });

  const result = await adapter.findEngineeringIssueByMarker({
    projectKey: "ENG",
    idempotencyMarker: "cluster-123"
  });

  assert.equal(result.status, "duplicate");
  assert.equal(result.code, "jira_duplicate_marker");
  assert.equal(result.matchCount, 2);
  assert.deepEqual(result.matchingIssueKeys, ["ENG-88", "ENG-89"]);
  assert.equal(calls.length, 1);
});

test("createEngineeringIssue verifies a lost create response and reuses exactly one match", async () => {
  let created = false;
  let createCalls = 0;
  let searchCalls = 0;
  const { adapter, calls } = makeClient((path) => {
    if (path.includes("/search/jql")) {
      searchCalls += 1;
      return response(200, {
        issues: created
          ? [{ id: "99", key: "ENG-99", self: "https://example.atlassian.net/rest/api/3/issue/ENG-99" }]
          : []
      });
    }
    if (path === "/rest/api/3/issue") {
      createCalls += 1;
      created = true;
      throw new Error("Socket closed after Jira accepted the create.");
    }
    throw new Error(`Unexpected path ${path}`);
  });

  const result = await adapter.createEngineeringIssue({
    projectKey: "ENG",
    issueTypeId: "10020",
    summary: "Investigate recurring issue",
    description: { type: "doc", version: 1, content: [] },
    idempotencyMarker: "cluster-123"
  });

  assert.equal(result.outcome, "recovered");
  assert.equal(result.key, "ENG-99");
  assert.equal(result.reused, true);
  assert.equal(result.recoveredAfterUncertainCreate, true);
  assert.equal(result.causeCode, "jira_network_error");
  assert.equal(createCalls, 1);
  assert.equal(searchCalls, 2);
  assert.equal(calls.filter((call) => call.path === "/rest/api/3/issue").length, 1);
});

test("createEngineeringIssue verifies an empty successful response as an uncertain outcome", async () => {
  let createCalls = 0;
  let searchCalls = 0;
  const { adapter } = makeClient((path) => {
    if (path.includes("/search/jql")) {
      searchCalls += 1;
      return response(200, {
        issues: searchCalls === 2
          ? [{ id: "99", key: "ENG-99", self: "https://example.atlassian.net/rest/api/3/issue/ENG-99" }]
          : []
      });
    }
    if (path === "/rest/api/3/issue") {
      createCalls += 1;
      return response(201, null);
    }
    throw new Error(`Unexpected path ${path}`);
  });

  const result = await adapter.createEngineeringIssue({
    projectKey: "ENG",
    issueTypeId: "10020",
    summary: "Investigate recurring issue",
    description: { type: "doc", version: 1, content: [] },
    idempotencyMarker: "cluster-123"
  });

  assert.equal(result.outcome, "recovered");
  assert.equal(result.key, "ENG-99");
  assert.equal(result.reused, true);
  assert.equal(createCalls, 1);
  assert.equal(searchCalls, 2);
});

test("createEngineeringIssue returns uncertain when marker verification finds no match", async () => {
  let createCalls = 0;
  let searchCalls = 0;
  const { adapter, calls } = makeClient((path) => {
    if (path.includes("/search/jql")) {
      searchCalls += 1;
      return response(200, { issues: [] });
    }
    if (path === "/rest/api/3/issue") {
      createCalls += 1;
      throw new Error("Socket timed out while awaiting Jira.");
    }
    throw new Error(`Unexpected path ${path}`);
  });

  const result = await adapter.createEngineeringIssue({
    projectKey: "ENG",
    issueTypeId: "10020",
    summary: "Investigate recurring issue",
    description: { type: "doc", version: 1, content: [] },
    idempotencyMarker: "cluster-123"
  });

  assert.equal(result.outcome, "uncertain");
  assert.equal(result.status, "uncertain");
  assert.equal(result.code, "jira_create_outcome_uncertain");
  assert.match(result.message, /Do not submit another create request automatically/u);
  assert.equal(createCalls, 1);
  assert.equal(searchCalls, 2);
  assert.equal(calls.filter((call) => call.path === "/rest/api/3/issue").length, 1);
});

test("createEngineeringIssue returns uncertain when post-create marker verification fails", async () => {
  let searchCalls = 0;
  const { adapter } = makeClient((path) => {
    if (path.includes("/search/jql")) {
      searchCalls += 1;
      return searchCalls === 1
        ? response(200, { issues: [] })
        : response(403, { errorMessages: ["Browse permission missing"] });
    }
    if (path === "/rest/api/3/issue") throw new Error("Connection reset.");
    throw new Error(`Unexpected path ${path}`);
  });

  const result = await adapter.createEngineeringIssue({
    projectKey: "ENG",
    issueTypeId: "10020",
    summary: "Investigate recurring issue",
    description: { type: "doc", version: 1, content: [] },
    idempotencyMarker: "cluster-123"
  });

  assert.equal(result.outcome, "uncertain");
  assert.equal(result.code, "jira_create_outcome_uncertain");
  assert.match(result.message, /Marker verification also failed/u);
  assert.equal(searchCalls, 2);
});

test("createEngineeringIssue returns duplicate outcome rather than choosing a marker match", async () => {
  let createCalls = 0;
  const { adapter, calls } = makeClient((path) => {
    if (path.includes("/search/jql")) return response(200, {
      issues: [
        { id: "88", key: "ENG-88" },
        { id: "89", key: "ENG-89" }
      ]
    });
    if (path === "/rest/api/3/issue") createCalls += 1;
    throw new Error(`Unexpected path ${path}`);
  });

  const result = await adapter.createEngineeringIssue({
    projectKey: "ENG",
    issueTypeId: "10020",
    summary: "Investigate recurring issue",
    description: { type: "doc", version: 1, content: [] },
    idempotencyMarker: "cluster-123"
  });

  assert.equal(result.outcome, "duplicate");
  assert.equal(result.code, "jira_duplicate_marker");
  assert.deepEqual(result.matchingIssueKeys, ["ENG-88", "ENG-89"]);
  assert.equal(createCalls, 0);
  assert.equal(calls.length, 1);
});

test("createEngineeringIssue keeps a received permission rejection definitive", async () => {
  let searchCalls = 0;
  let createCalls = 0;
  const { adapter } = makeClient((path) => {
    if (path.includes("/search/jql")) {
      searchCalls += 1;
      return response(200, { issues: [] });
    }
    if (path === "/rest/api/3/issue") {
      createCalls += 1;
      return response(403, { errorMessages: ["Create permission missing"] });
    }
    throw new Error(`Unexpected path ${path}`);
  });

  await assert.rejects(
    adapter.createEngineeringIssue({
      projectKey: "ENG",
      issueTypeId: "10020",
      summary: "Investigate recurring issue",
      description: { type: "doc", version: 1, content: [] },
      idempotencyMarker: "cluster-123"
    }),
    (error) => error.code === "jira_permission_denied" && error.status === 403
  );
  assert.equal(createCalls, 1);
  assert.equal(searchCalls, 1);
});

test("linkCustomerIssues resolves relationship labels and preserves per-issue failures", async () => {
  const { adapter, calls } = makeClient((path, options) => {
    if (path.startsWith("/rest/api/3/issue/ENG-5?fields=issuelinks")) return response(200, {
      key: "ENG-5",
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
        key: "ENG-5",
        fields: {
          issuelinks: [{
            type: { id: "1", name: "Relates" },
            inwardIssue: { key: "SUP-1" }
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
      key: "ENG-5",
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

test("engineering candidates include old unresolved issues and recently resolved issues", async () => {
  const oldUnresolved = issue("41", "ENG-41", {
    created: "2020-01-01T00:00:00.000Z",
    resolution: null,
    status: { statusCategory: { key: "indeterminate" } }
  });
  const recentlyResolved = issue("42", "ENG-42", {
    created: "2020-02-01T00:00:00.000Z",
    resolution: { name: "Fixed" },
    status: { statusCategory: { key: "done" } }
  });
  let engineeringJql = "";

  const { adapter } = makeClient((path, options) => {
    if (path.includes("/search/jql")) {
      const jql = JSON.parse(options.body).jql;
      if (jql.includes("project = SUP")) return response(200, { issues: [] });
      if (jql.includes("project = ENG") && jql.includes("resolution IS EMPTY OR resolved >=")) {
        engineeringJql = jql;
        return response(200, { issues: [oldUnresolved, recentlyResolved] });
      }
      if (jql.includes("resolution IS NOT EMPTY")) {
        return response(200, { issues: [recentlyResolved] });
      }
      if (jql.includes("resolution IS EMPTY")) {
        return response(200, { issues: [oldUnresolved] });
      }
    }
    if (path.includes("/changelog/bulkfetch")) {
      return response(200, { issueChangeLogs: [] });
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

  assert.deepEqual(
    result.engineeringIssues.map((item) => item.key),
    ["ENG-41", "ENG-42"]
  );
  assert.match(engineeringJql, /resolution IS EMPTY OR resolved >= -90d/u);
  assert.doesNotMatch(engineeringJql, /created >=/u);
});

test("assignable-user lookup uses the 1000-user bound and optional query filter", async () => {
  let requestedUrl = "";
  const users = Array.from({ length: 1000 }, (_, index) => ({
    accountId: `account-${index}`,
    displayName: `Developer ${index}`,
    active: true
  }));
  const { adapter } = makeClient((path) => {
    requestedUrl = path;
    return response(200, users);
  });

  const result = await adapter.listAssignableUsers({
    projectKey: "ENG",
    query: "developer 99"
  });

  const params = new URL(requestedUrl, "https://example.atlassian.net").searchParams;
  assert.equal(params.get("maxResults"), "1000");
  assert.equal(params.get("query"), "developer 99");
  assert.equal(result.users.length, 1000);
  assert.equal(result.truncated, true);
  assert.ok(result.warnings.some((warning) => /first 1000 directory users/u.test(warning)));
  assert.ok(result.warnings.some((warning) => /[Aa]dditional matching users may be omitted/u.test(warning)));
});

test("listIssueTypes follows project metadata pagination", async () => {
  const calls = [];
  const firstPage = Array.from({ length: 50 }, (_, index) => ({
    id: String(index + 1),
    name: `Issue type ${index + 1}`,
    subtask: false
  }));
  const { adapter } = makeClient((path) => {
    calls.push(path);
    const params = new URL(path, "https://example.atlassian.net").searchParams;
    if (params.get("startAt") === "0") {
      return response(200, {
        issueTypes: firstPage,
        startAt: 0,
        maxResults: 50,
        total: 51
      });
    }
    return response(200, {
      issueTypes: [{ id: "51", name: "Incident", subtask: false }],
      startAt: 50,
      maxResults: 50,
      total: 51
    });
  });

  const result = await adapter.listIssueTypes({ projectKey: "ENG" });

  assert.equal(result.issueTypes.length, 51);
  assert.equal(result.issueTypes.at(-1).id, "51");
  assert.equal(result.truncated, false);
  assert.equal(calls.length, 2);
  assert.equal(new URL(calls[0], "https://example.atlassian.net").searchParams.get("startAt"), "0");
  assert.equal(new URL(calls[1], "https://example.atlassian.net").searchParams.get("startAt"), "50");
});

test("linkCustomerIssues fails closed when issuelinks is missing or malformed", async () => {
  const invalidResponses = [
    { key: "ENG-5", fields: {} },
    { key: "ENG-5", fields: { issuelinks: "not-an-array" } },
    { key: "ENG-5", fields: { issuelinks: [{ type: { name: "Relates" } }] } }
  ];

  for (const currentIssue of invalidResponses) {
    const { adapter, calls } = makeClient((path) => {
      if (path.startsWith("/rest/api/3/issue/ENG-5?fields=issuelinks")) {
        return response(200, currentIssue);
      }
      throw new Error(`Unexpected request after invalid link preflight: ${path}`);
    });

    const result = await adapter.linkCustomerIssues({
      engineeringIssueKey: "ENG-5",
      customerIssueKeys: ["SUP-1"],
      linkTypeName: "relates to"
    });

    assert.equal(result.length, 1);
    assert.equal(result[0].success, false);
    assert.equal(result[0].code, "jira_link_preflight_invalid_response");
    assert.match(result[0].message, /No customer issue links were created/u);
    assert.equal(calls.length, 1);
    assert.equal(calls.some((call) => call.path === "/rest/api/3/issueLink"), false);
  }
});

test("linkCustomerIssues does not write when link preflight is denied", async () => {
  const { adapter, calls } = makeClient((path) => {
    if (path.startsWith("/rest/api/3/issue/ENG-5?fields=issuelinks")) {
      return response(403, { errorMessages: ["Browse permission missing"] });
    }
    throw new Error(`Unexpected request after denied preflight: ${path}`);
  });

  const result = await adapter.linkCustomerIssues({
    engineeringIssueKey: "ENG-5",
    customerIssueKeys: ["SUP-1", "SUP-2"],
    linkTypeName: "relates to"
  });

  assert.deepEqual(result.map((item) => item.success), [false, false]);
  assert.ok(result.every((item) => item.code === "jira_permission_denied"));
  assert.equal(calls.length, 1);
  assert.equal(calls.some((call) => call.path === "/rest/api/3/issueLink"), false);
});

test("failed assignment can be retried without creating another engineering issue", async () => {
  let assignmentAttempts = 0;
  let creates = 0;
  const { adapter } = makeClient((path) => {
    if (path.includes("/search/jql")) return response(200, { issues: [] });
    if (path === "/rest/api/3/issue") {
      creates += 1;
      return response(201, {
        id: "99",
        key: "ENG-99",
        self: "https://example.atlassian.net/rest/api/3/issue/ENG-99"
      });
    }
    if (path.endsWith("/assignee")) {
      assignmentAttempts += 1;
      return assignmentAttempts === 1
        ? response(403, { errorMessages: ["Assign permission missing"] })
        : response(204, null);
    }
    throw new Error(`Unexpected path ${path}`);
  });

  const created = await adapter.createEngineeringIssue({
    projectKey: "ENG",
    issueTypeId: "10020",
    summary: "Investigate recurring issue",
    description: { type: "doc", version: 1, content: [] },
    assigneeAccountId: "dev-a",
    idempotencyMarker: "cluster-retry"
  });
  assert.equal(created.key, "ENG-99");
  assert.equal(created.assignment, undefined);
  await assert.rejects(adapter.assignIssue({
    issueKey: created.key,
    assigneeAccountId: "dev-a"
  }), /Assign permission missing/u);

  const retried = await adapter.assignIssue({
    issueKey: created.key,
    assigneeAccountId: "dev-a"
  });

  assert.deepEqual(retried, {
    issueKey: "ENG-99",
    assigneeAccountId: "dev-a",
    success: true
  });
  assert.equal(creates, 1);
  assert.equal(assignmentAttempts, 2);
});

test("linkCustomerIssues recovers partial link failure without recreating existing links", async () => {
  const successfulLinks = new Set();
  let failSecondIssueOnce = true;
  const writeAttempts = [];

  const { adapter } = makeClient((path, options) => {
    if (path.startsWith("/rest/api/3/issue/ENG-5?fields=issuelinks")) {
      return response(200, {
        key: "ENG-5",
        fields: {
          issuelinks: [...successfulLinks].map((key) => ({
            type: { id: "1", name: "Relates" },
            inwardIssue: { key }
          }))
        }
      });
    }
    if (path === "/rest/api/3/issueLinkType") {
      return response(200, {
        issueLinkTypes: [{ id: "1", name: "Relates", inward: "relates to", outward: "relates to" }]
      });
    }
    if (path === "/rest/api/3/issueLink") {
      const payload = JSON.parse(options.body);
      const customerKey = payload.inwardIssue.key;
      writeAttempts.push(customerKey);
      if (customerKey === "SUP-2" && failSecondIssueOnce) {
        failSecondIssueOnce = false;
        return response(403, { errorMessages: ["Link permission missing"] });
      }
      successfulLinks.add(customerKey);
      return response(201, null);
    }
    throw new Error(`Unexpected path ${path}`);
  });

  const firstAttempt = await adapter.linkCustomerIssues({
    engineeringIssueKey: "ENG-5",
    customerIssueKeys: ["SUP-1", "SUP-2"],
    linkTypeName: "relates to"
  });
  assert.deepEqual(firstAttempt.map((item) => item.success), [true, false]);

  const retry = await adapter.linkCustomerIssues({
    engineeringIssueKey: "ENG-5",
    customerIssueKeys: ["SUP-1", "SUP-2"],
    linkTypeName: "relates to"
  });

  assert.deepEqual(retry.map((item) => item.success), [true, true]);
  assert.equal(retry[0].alreadyLinked, true);
  assert.equal(writeAttempts.filter((key) => key === "SUP-1").length, 1);
  assert.equal(writeAttempts.filter((key) => key === "SUP-2").length, 2);
});
