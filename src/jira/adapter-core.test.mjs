import assert from "node:assert/strict";
import { test } from "node:test";
import { createJiraAdapter, validateJiraRoutePath } from "./adapter-core.mjs";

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

test("fetchDashboardIssues records authentication and exhausted transport failures as incomplete coverage", async () => {
  for (const failureKind of ["unauthorized", "network"]) {
    let customerAttempts = 0;
    const { adapter } = makeClient((path, options) => {
      if (path.includes("/search/jql")) {
        const jql = JSON.parse(options.body).jql;
        if (jql.includes("project = SUP")) {
          customerAttempts += 1;
          if (failureKind === "unauthorized") return response(401, { errorMessages: ["Authentication is required"] });
          throw new Error("Temporary connection failure");
        }
        return response(200, { issues: [] });
      }
      if (path.includes("multiProjectSearch")) return response(200, []);
      throw new Error(`Unexpected path ${path}`);
    });
    const result = await adapter.fetchDashboardIssues({
      customerProjectKeys: ["SUP"], engineeringProjectKeys: ["ENG"], targetProjectKey: "ENG", lookbackDays: 90
    });
    assert.equal(result.coverage.analysisComplete, false, failureKind);
    assert.deepEqual(result.coverage.customer.failedProjectKeys, ["SUP"], failureKind);
    assert.ok(result.coverage.warnings.some(warning => failureKind === "unauthorized"
      ? /Authentication is required/u.test(warning) : /Temporary connection failure/u.test(warning)), failureKind);
    assert.equal(customerAttempts, failureKind === "network" ? 2 : 1);
  }
});

test("fetchDashboardIssues marks a failed continuation page as incomplete instead of returning partial success", async () => {
  const { adapter, calls } = makeClient((path, options) => {
    if (path.includes("/search/jql")) {
      const body = JSON.parse(options.body);
      if (body.jql.includes("project = SUP")) {
        if (!body.nextPageToken) return response(200, { issues: [issue("1", "SUP-1")], nextPageToken: "page-2" });
        return response(403, { errorMessages: ["Browse permission was revoked during pagination"] });
      }
      return response(200, { issues: [] });
    }
    if (path.includes("multiProjectSearch")) return response(200, []);
    throw new Error(`Unexpected path ${path}`);
  });
  const result = await adapter.fetchDashboardIssues({
    customerProjectKeys: ["SUP"], engineeringProjectKeys: ["ENG"], targetProjectKey: "ENG", lookbackDays: 90
  });
  assert.equal(result.coverage.analysisComplete, false);
  assert.deepEqual(result.coverage.customer.failedProjectKeys, ["SUP"]);
  assert.deepEqual(result.customerIssues, []);
  assert.ok(result.coverage.warnings.some(warning => /revoked during pagination/u.test(warning)));
  assert.equal(calls.filter(call => call.path.includes("/search/jql") &&
    JSON.parse(call.options.body).jql.includes("project = SUP")).length, 2);
});

test("fetchDashboardIssues marks a repeated JQL continuation token as truncated", async () => {
  const { adapter } = makeClient((path, options) => {
    if (path.includes("/search/jql")) {
      const body = JSON.parse(options.body);
      if (body.jql.includes("project = SUP")) return response(200, {
        issues: [issue(body.nextPageToken ? "2" : "1", body.nextPageToken ? "SUP-2" : "SUP-1")],
        nextPageToken: "same-token"
      });
      return response(200, { issues: [] });
    }
    if (path.includes("multiProjectSearch")) return response(200, []);
    throw new Error(`Unexpected path ${path}`);
  });
  const result = await adapter.fetchDashboardIssues({
    customerProjectKeys: ["SUP"], engineeringProjectKeys: ["ENG"], targetProjectKey: "ENG", lookbackDays: 90
  });
  assert.equal(result.coverage.analysisComplete, false);
  assert.equal(result.coverage.customer.truncated, true);
  assert.equal(result.customerIssues.length, 2);
  assert.ok(result.coverage.warnings.some(warning => /repeated a search pagination token/u.test(warning)));
});

test("fetchDashboardIssues treats missing or malformed source issue links as incomplete coverage", async () => {
  const invalidIssues = [];
  const missingLinks = issue("1", "SUP-1");
  delete missingLinks.fields.issuelinks;
  invalidIssues.push(missingLinks);
  invalidIssues.push(issue("2", "SUP-2", { issuelinks: "not-an-array" }));
  invalidIssues.push(issue("3", "SUP-3", { issuelinks: [{ type: { name: "Relates" } }] }));
  for (const malformedIssue of invalidIssues) {
    const { adapter } = makeClient((path, options) => {
      if (path.includes("/search/jql")) {
        const jql = JSON.parse(options.body).jql;
        return jql.includes("project = SUP") ? response(200, { issues: [malformedIssue] }) : response(200, { issues: [] });
      }
      if (path.includes("multiProjectSearch")) return response(200, []);
      throw new Error(`Unexpected path ${path}`);
    });
    const result = await adapter.fetchDashboardIssues({
      customerProjectKeys: ["SUP"], engineeringProjectKeys: ["ENG"], targetProjectKey: "ENG", lookbackDays: 90
    });
    assert.equal(result.coverage.analysisComplete, false);
    assert.deepEqual(result.coverage.customer.failedProjectKeys, ["SUP"]);
    assert.deepEqual(result.customerIssues, []);
    assert.ok(result.coverage.warnings.some(warning => /issuelinks|issue-link data/u.test(warning)));
  }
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
          created: Math.floor(Date.parse("2026-05-01T10:00:00.000Z") / 1000),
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
  assert.deepEqual(result.historicalIssues[0].assignmentHistory, [
    { accountId: "dev-a", assignedAt: "2026-05-01T10:00:00.000Z" },
    { accountId: "dev-a", assignedAt: "2026-05-04T10:00:00.000Z" },
    { accountId: "dev-b", assignedAt: "2026-05-04T10:00:00.000Z" }
  ]);
  assert.deepEqual(result.developers, [
    { accountId: "dev-a", displayName: "Developer A" },
    { accountId: "dev-b", displayName: "Developer B" }
  ]);
  assert.equal(result.coverage.history.truncated, false);
});

test("assignment history follows bulkfetch nextPageToken and includes transitions from later pages", async () => {
  const historical = issue("31", "ENG-31", {
    status: { statusCategory: { key: "done" } },
    resolution: { name: "Done" }
  });
  const bulkFetchBodies = [];
  const { adapter } = makeClient((path, options) => {
    if (path.includes("/search/jql")) {
      const jql = JSON.parse(options.body).jql;
      return jql.includes("resolution IS NOT EMPTY")
        ? response(200, { issues: [historical] })
        : response(200, { issues: [] });
    }
    if (path.includes("/changelog/bulkfetch")) {
      const body = JSON.parse(options.body);
      bulkFetchBodies.push(body);
      if (!body.nextPageToken) {
        return response(200, {
          issueChangeLogs: [{
            issueId: "31",
            changeHistories: [{
              created: "2026-05-01T10:00:00.000Z",
              items: [{ field: "assignee", from: null, to: "dev-a" }]
            }]
          }],
          nextPageToken: "history-page-2"
        });
      }
      if (body.nextPageToken === "history-page-2") {
        return response(200, {
          issueChangeLogs: [{
            issueId: "31",
            changeHistories: [{
              created: "2026-05-04T10:00:00.000Z",
              items: [{ field: "assignee", from: "dev-a", to: "dev-b" }]
            }]
          }]
        });
      }
      throw new Error(`Unexpected changelog token ${body.nextPageToken}`);
    }
    if (path.includes("multiProjectSearch")) {
      return response(200, [
        { accountId: "dev-a", displayName: "Developer A", active: true },
        { accountId: "dev-b", displayName: "Developer B", active: true }
      ]);
    }
    throw new Error(`Unexpected path ${path}`);
  });

  const result = await adapter.fetchDashboardIssues({
    customerProjectKeys: ["SUP"],
    engineeringProjectKeys: ["ENG"],
    targetProjectKey: "ENG",
    lookbackDays: 90
  });

  assert.equal(bulkFetchBodies.length, 2);
  assert.equal(bulkFetchBodies[0].nextPageToken, undefined);
  assert.equal(bulkFetchBodies[1].nextPageToken, "history-page-2");
  assert.deepEqual(result.historicalIssues[0].assignmentHistory, [
    { accountId: "dev-a", assignedAt: "2026-05-01T10:00:00.000Z" },
    { accountId: "dev-a", assignedAt: "2026-05-04T10:00:00.000Z" },
    { accountId: "dev-b", assignedAt: "2026-05-04T10:00:00.000Z" }
  ]);
  assert.deepEqual(result.historicalIssues[0].assignedAccountIds, ["dev-a", "dev-b"]);
  assert.equal(result.coverage.history.truncated, false);
  assert.equal(result.coverage.analysisComplete, true);
});

test("assignment history stops on a repeated bulkfetch token and marks history incomplete", async () => {
  const historical = issue("32", "ENG-32", {
    status: { statusCategory: { key: "done" } },
    resolution: { name: "Done" }
  });
  const bulkFetchBodies = [];
  const repeatedPage = {
    issueChangeLogs: [{
      issueId: "32",
      changeHistories: [{
        created: "2026-05-06T10:00:00.000Z",
        items: [{ field: "assignee", from: null, to: "dev-a" }]
      }]
    }],
    nextPageToken: "repeat-history-token"
  };
  const { adapter } = makeClient((path, options) => {
    if (path.includes("/search/jql")) {
      const jql = JSON.parse(options.body).jql;
      return jql.includes("resolution IS NOT EMPTY")
        ? response(200, { issues: [historical] })
        : response(200, { issues: [] });
    }
    if (path.includes("/changelog/bulkfetch")) {
      bulkFetchBodies.push(JSON.parse(options.body));
      return response(200, repeatedPage);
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

  assert.equal(bulkFetchBodies.length, 2, "repeated tokens must stop pagination instead of looping");
  assert.equal(bulkFetchBodies[0].nextPageToken, undefined);
  assert.equal(bulkFetchBodies[1].nextPageToken, "repeat-history-token");
  assert.equal(result.coverage.history.truncated, true);
  assert.equal(result.coverage.analysisComplete, false);
  assert.ok(result.coverage.history.warnings.some(
    warning => /repeated a changelog pagination token/u.test(warning)
  ));
  assert.deepEqual(result.historicalIssues[0].assignmentHistory, [
    { accountId: "dev-a", assignedAt: "2026-05-06T10:00:00.000Z" }
  ], "duplicate page content should not duplicate assignment events");
});

test("fetchDashboardIssues marks malformed bulk changelog records as incomplete", async () => {
  const historical = issue("30", "ENG-30", { status: { statusCategory: { key: "done" } }, resolution: { name: "Done" } });
  const { adapter } = makeClient((path, options) => {
    if (path.includes("/search/jql")) return JSON.parse(options.body).jql.includes("resolution IS NOT EMPTY")
      ? response(200, { issues: [historical] }) : response(200, { issues: [] });
    if (path.includes("/changelog/bulkfetch")) return response(200, {
      issueChangeLogs: [{ issueId: "30", changeHistories: "malformed" }]
    });
    if (path.includes("multiProjectSearch")) return response(200, []);
    throw new Error(`Unexpected path ${path}`);
  });
  const result = await adapter.fetchDashboardIssues({
    customerProjectKeys: ["SUP"], engineeringProjectKeys: ["ENG"], targetProjectKey: "ENG", lookbackDays: 90
  });
  assert.equal(result.coverage.analysisComplete, false);
  assert.equal(result.coverage.history.truncated, true);
  assert.ok(result.coverage.history.warnings.some(warning => /malformed changelog history/u.test(warning)));
});

test("fetchDashboardIssues treats malformed assignable-user responses as incomplete history coverage", async () => {
  const { adapter } = makeClient(path => {
    if (path.includes("/search/jql")) return response(200, { issues: [] });
    if (path.includes("multiProjectSearch")) return response(200, { values: [] });
    throw new Error(`Unexpected path ${path}`);
  });
  const result = await adapter.fetchDashboardIssues({
    customerProjectKeys: ["SUP"], engineeringProjectKeys: ["ENG"], targetProjectKey: "ENG", lookbackDays: 90
  });
  assert.equal(result.coverage.analysisComplete, false);
  assert.equal(result.coverage.history.truncated, true);
  assert.ok(result.coverage.history.warnings.some(warning => /assignable-user search returned an invalid response/u.test(warning)));
});

test("checkEngineeringIssueVisibility requests only the issue key and validates an exact HTTP 200", async () => {
  let request;
  const { adapter, calls } = makeClient((path, options) => {
    request = { path, options };
    return response(200, {
      id: "99",
      key: "ENG-99",
      fields: { summary: "Must not be returned", description: "Private issue content" }
    });
  });

  const result = await adapter.checkEngineeringIssueVisibility({ issueKey: "ENG-99" });

  assert.deepEqual(result, { visible: true });
  assert.equal(request.path, "/rest/api/3/issue/ENG-99?fields=key");
  assert.equal(request.options.method, "GET");
  assert.equal(request.options.body, undefined);
  assert.equal(calls.length, 1);
});

test("checkEngineeringIssueVisibility returns only a denied status for HTTP 403 and 404", async () => {
  for (const status of [403, 404]) {
    const { adapter, calls } = makeClient(() =>
      response(status, { errorMessages: ["Sensitive Jira issue details must not escape."] })
    );

    assert.deepEqual(
      await adapter.checkEngineeringIssueVisibility({ issueKey: "ENG-99" }),
      { visible: false, status }
    );
    assert.equal(calls.length, 1);
  }
});

test("checkEngineeringIssueVisibility throws a sanitized typed error on network failure", async () => {
  const { adapter } = makeClient(() => {
    throw new Error("private transport diagnostic");
  });

  await assert.rejects(
    adapter.checkEngineeringIssueVisibility({ issueKey: "ENG-99" }),
    (error) => {
      assert.equal(error.name, "JiraVisibilityCheckError");
      assert.equal(error.code, "jira_network_error");
      assert.match(error.message, /could not be verified/u);
      assert.doesNotMatch(error.message, /private transport diagnostic/u);
      return true;
    }
  );
});

test("checkEngineeringIssueVisibility throws a sanitized typed error on HTTP 5xx", async () => {
  const { adapter } = makeClient(() =>
    response(503, { errorMessages: ["Sensitive Jira gateway details."] })
  );

  await assert.rejects(
    adapter.checkEngineeringIssueVisibility({ issueKey: "ENG-99" }),
    (error) => {
      assert.equal(error.name, "JiraVisibilityCheckError");
      assert.equal(error.status, 503);
      assert.equal(error.code, "jira_service_error");
      assert.match(error.message, /could not be verified/u);
      assert.doesNotMatch(error.message, /Sensitive Jira gateway details/u);
      return true;
    }
  );
});

test("checkEngineeringIssueVisibility rejects malformed and mismatched HTTP 200 bodies", async () => {
  const invalidBodies = [
    { id: "99", fields: { key: "ENG-99" } },
    { id: "99", key: "ENG-100", fields: {} }
  ];

  for (const body of invalidBodies) {
    const { adapter } = makeClient(() => response(200, body));
    await assert.rejects(
      adapter.checkEngineeringIssueVisibility({ issueKey: "ENG-99" }),
      (error) => {
        assert.equal(error.name, "JiraVisibilityCheckError");
        assert.equal(error.status, 502);
        assert.equal(error.code, "jira_visibility_invalid_response");
        return true;
      }
    );
  }
});

test("checkEngineeringIssueVisibility rejects an unreadable JSON success body", async () => {
  const { adapter } = makeClient(() => ({
    status: 200,
    statusText: "OK",
    ok: true,
    headers: { get: () => null },
    async text() {
      return "{ malformed json";
    }
  }));

  await assert.rejects(
    adapter.checkEngineeringIssueVisibility({ issueKey: "ENG-99" }),
    (error) => {
      assert.equal(error.name, "JiraVisibilityCheckError");
      assert.equal(error.status, 200);
      assert.equal(error.code, "jira_visibility_invalid_response");
      return true;
    }
  );
});

test("checkEngineeringIssueVisibility rejects unexpected successful statuses", async () => {
  const { adapter } = makeClient(() => response(201, { key: "ENG-99" }));

  await assert.rejects(
    adapter.checkEngineeringIssueVisibility({ issueKey: "ENG-99" }),
    (error) => {
      assert.equal(error.name, "JiraVisibilityCheckError");
      assert.equal(error.status, 201);
      assert.equal(error.code, "jira_visibility_unexpected_status");
      return true;
    }
  );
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

test("reconcileEngineeringIssue returns an inconclusive result for an empty marker search", async () => {
  const { adapter, calls } = makeClient((path) => {
    if (path.includes("/search/jql")) return response(200, { issues: [] });
    throw new Error("An ambiguous create must not trigger another issue write.");
  });

  const result = await adapter.reconcileEngineeringIssue({
    projectKey: "ENG",
    idempotencyMarker: "cluster-123"
  });

  assert.equal(result.status, "inconclusive");
  assert.equal(result.code, "jira_marker_not_visible");
  assert.match(result.message, /eventually consistent/u);
  assert.equal(calls.some((call) => call.path === "/rest/api/3/issue"), false);
});

test("reconcileEngineeringIssue returns a visible marker match without creating an issue", async () => {
  const { adapter, calls } = makeClient((path) => {
    if (path.includes("/search/jql")) return response(200, {
      issues: [{
        id: "88",
        key: "ENG-88",
        self: "https://example.atlassian.net/rest/api/3/issue/ENG-88"
      }]
    });
    throw new Error(`Unexpected path ${path}`);
  });

  const result = await adapter.reconcileEngineeringIssue({
    projectKey: "ENG",
    idempotencyMarker: "cluster-123"
  });

  assert.equal(result.status, "found");
  assert.equal(result.issue.key, "ENG-88");
  assert.equal(result.issue.reused, true);
  assert.equal(calls.some((call) => call.path === "/rest/api/3/issue"), false);
});

test("reconcileEngineeringIssue returns inconclusive when the marker search fails", async () => {
  const { adapter, calls } = makeClient((path) => {
    if (path.includes("/search/jql")) return response(403, { errorMessages: ["Browse permission missing"] });
    throw new Error(`Unexpected path ${path}`);
  });

  const result = await adapter.reconcileEngineeringIssue({
    projectKey: "ENG",
    idempotencyMarker: "cluster-123"
  });

  assert.equal(result.status, "inconclusive");
  assert.equal(result.code, "jira_permission_denied");
  assert.equal(calls.some((call) => call.path === "/rest/api/3/issue"), false);
});

test("createEngineeringIssue marks a lost create response as an unknown outcome", async () => {
  const { adapter } = makeClient((path) => {
    if (path.includes("/search/jql")) return response(200, { issues: [] });
    if (path === "/rest/api/3/issue") throw new Error("Socket closed after Jira accepted the request.");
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
    (error) => {
      assert.equal(error.code, "jira_network_error");
      assert.equal(error.outcomeUnknown, true);
      assert.equal(error.reconciliationRequired, false);
      return true;
    }
  );
});

test("createEngineeringIssue marks a Jira 5xx create response for reconciliation", async () => {
  const { adapter, calls } = makeClient((path) => {
    if (path.includes("/search/jql")) return response(200, { issues: [] });
    if (path === "/rest/api/3/issue") {
      return response(500, { errorMessages: ["Jira gateway failed after accepting the request."] });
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
    (error) => {
      assert.equal(error.outcomeUnknown, true);
      assert.equal(error.reconciliationRequired, false);
      assert.equal(error.status, 500);
      return true;
    }
  );
  assert.equal(calls.filter((call) => call.path === "/rest/api/3/issue").length, 1);
});

test("createEngineeringIssue marks a Jira 408 timeout for reconciliation without retrying", async () => {
  const { adapter, calls } = makeClient((path) => {
    if (path.includes("/search/jql")) return response(200, { issues: [] });
    if (path === "/rest/api/3/issue") {
      return response(408, { errorMessages: ["Jira gateway timed out."] });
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
    (error) => {
      assert.equal(error.status, 408);
      assert.equal(error.outcomeUnknown, true);
      assert.equal(error.reconciliationRequired, false);
      return true;
    }
  );
  assert.equal(calls.filter((call) => call.path === "/rest/api/3/issue").length, 1);
});

test("createEngineeringIssue does not mark a failed preflight marker search as an unknown create", async () => {
  const { adapter, calls } = makeClient((path) => {
    if (path.includes("/search/jql")) return response(403, { errorMessages: ["Browse permission missing"] });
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
    (error) => {
      assert.equal(error.code, "jira_permission_denied");
      assert.notEqual(error.outcomeUnknown, true);
      assert.notEqual(error.reconciliationRequired, true);
      return true;
    }
  );
  assert.equal(calls.some((call) => call.path === "/rest/api/3/issue"), false);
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
            type: { id: "100", name: "Blocks" },
            outwardIssue: { key: "ENG-5" },
            inwardIssue: { key: "SUP-1" }
          }]
        }
      });
    }
    if (path === "/rest/api/3/issueLinkType") return response(200, {
      issueLinkTypes: [{ id: "100", name: "Blocks", inward: "is blocked by", outward: "blocks" }]
    });
    throw new Error(`Unexpected write for existing link: ${path}`);
  });

  const result = await adapter.linkCustomerIssues({
    engineeringIssueKey: "ENG-5",
    customerIssueKeys: ["SUP-1"],
    linkTypeName: "blocks"
  });

  assert.deepEqual(result, [{
    customerIssueKey: "SUP-1",
    success: true,
    alreadyLinked: true
  }]);
  assert.equal(calls.filter((call) => call.path === "/rest/api/3/issueLink").length, 0);
});

test("linkCustomerIssues does not treat a reverse-direction relationship as already linked", async () => {
  const writeBodies = [];
  const { adapter, calls } = makeClient((path, options) => {
    if (path.startsWith("/rest/api/3/issue/ENG-5?fields=issuelinks")) {
      return response(200, {
        key: "ENG-5",
        fields: {
          issuelinks: [{
            type: { id: "100", name: "Blocks" },
            // This is the reverse of the requested relationship:
            // the customer issue is outward and engineering is inward.
            outwardIssue: { key: "SUP-1" },
            inwardIssue: { key: "ENG-5" }
          }]
        }
      });
    }
    if (path === "/rest/api/3/issueLinkType") return response(200, {
      issueLinkTypes: [{ id: "100", name: "Blocks", inward: "is blocked by", outward: "blocks" }]
    });
    if (path === "/rest/api/3/issueLink") {
      writeBodies.push(JSON.parse(options.body));
      return response(201, null);
    }
    throw new Error(`Unexpected path ${path}`);
  });

  const result = await adapter.linkCustomerIssues({
    engineeringIssueKey: "ENG-5",
    customerIssueKeys: ["SUP-1"],
    linkTypeName: "blocks"
  });

  assert.deepEqual(result, [{ customerIssueKey: "SUP-1", success: true }]);
  assert.equal(writeBodies.length, 1, "the reverse relationship must not satisfy the requested link");
  assert.equal(writeBodies[0].type.name, "Blocks");
  assert.deepEqual(writeBodies[0].outwardIssue, { key: "ENG-5" });
  assert.deepEqual(writeBodies[0].inwardIssue, { key: "SUP-1" });
  assert.equal(calls.filter((call) => call.path === "/rest/api/3/issueLink").length, 1);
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
  }), (error) => {
    assert.equal(error.code, "jira_duplicate_marker");
    assert.equal(error.reconciliationRequired, true);
    assert.notEqual(error.outcomeUnknown, true);
    assert.match(error.message, /Manual duplicate reconciliation is required/u);
    return true;
  });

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


test("validateJiraRoutePath allows only EFO Jira endpoints and safe query parameters", () => {
  const approved = [
    "/rest/api/3/search/jql",
    "/rest/api/3/project/search?startAt=0&maxResults=50&orderBy=key&query=payments+%26+billing",
    "/rest/api/3/user/assignable/multiProjectSearch?projectKeys=ENG&startAt=0&maxResults=1000&query=alex",
    "/rest/api/3/issue/createmeta/ENG/issuetypes?startAt=50&maxResults=50",
    "/rest/api/3/issue/ENG-42?fields=key",
    "/rest/api/3/issue/ENG-42?fields=issuelinks",
    "/rest/api/3/issue/ENG-42/assignee",
    "/rest/api/3/issueLinkType",
    "/rest/api/3/changelog/bulkfetch",
    "/rest/api/3/issue",
    "/rest/api/3/issueLink"
  ];

  for (const path of approved) {
    assert.equal(validateJiraRoutePath(path), path);
  }
});

test("validateJiraRoutePath rejects absolute, unknown and manipulated Jira paths", () => {
  const rejected = [
    "https://attacker.example/rest/api/3/project/search",
    "//attacker.example/rest/api/3/project/search",
    "/rest/api/3/../../admin",
    "/rest/api/3/issue/ENG-1%2F..%2Fadmin",
    "/rest/api/3/issue/ENG-1?fields=key&admin=true",
    "/rest/api/3/project/search?startAt=0&startAt=5&maxResults=50&orderBy=key",
    "/rest/api/3/project/search?startAt=-1&maxResults=50&orderBy=key",
    "/rest/api/3/project/search?startAt=0&maxResults=5000&orderBy=key",
    "/rest/api/3/project/search?startAt=0&maxResults=50&orderBy=created"
  ];

  for (const path of rejected) {
    assert.throws(() => validateJiraRoutePath(path), TypeError, path);
  }
});
