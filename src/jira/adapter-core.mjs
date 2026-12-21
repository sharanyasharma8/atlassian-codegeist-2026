const PAGE_SIZE = 50;
const MAX_PAGES_PER_SEARCH = 2;
const MAX_ISSUES_PER_PROJECT = PAGE_SIZE * MAX_PAGES_PER_SEARCH;
const MAX_HISTORY_PAGES = 3;
const HISTORY_PAGE_SIZE = 1000;
const HISTORICAL_WINDOW_DAYS = 365;
const MAX_PROJECTS_PER_RUN = 4;
const MAX_LINKED_CUSTOMER_ISSUES = 25;
const MAX_ASSIGNABLE_USERS = 1000;
const CUSTOMER_ISSUE_FIELDS = [
  "project", "summary", "description", "status", "priority", "assignee",
  "labels", "components", "issuelinks", "resolution", "duedate", "created", "updated"
];
const ENGINEERING_ISSUE_FIELDS = [
  "project", "summary", "description", "status", "priority", "assignee",
  "labels", "components", "issuelinks", "resolution", "duedate", "created", "updated"
];
const HISTORICAL_ISSUE_FIELDS = [
  "project", "summary", "description", "status", "priority", "assignee",
  "labels", "components", "issuelinks", "resolution", "duedate", "created", "updated"
];
// Workload aggregation uses only assignee, status/resolution and due date.
// Text and relationship fields are deliberately omitted from this query.
const ACTIVE_WORK_ISSUE_FIELDS = ["assignee", "status", "resolution", "duedate"];
const PROJECT_KEY_PATTERN = /^[A-Z][A-Z0-9_]{0,19}$/u;
const ISSUE_KEY_PATTERN = /^[A-Z][A-Z0-9_]{0,19}-\d+$/u;

const TRUSTED_JIRA_ROUTE_RULES = [
  { pattern: /^\/rest\/api\/3\/search\/jql$/u, query: [] },
  { pattern: /^\/rest\/api\/3\/project\/search$/u, query: ["startAt", "maxResults", "orderBy", "query"] },
  { pattern: /^\/rest\/api\/3\/user\/assignable\/multiProjectSearch$/u, query: ["projectKeys", "startAt", "maxResults", "query"] },
  { pattern: /^\/rest\/api\/3\/issue\/createmeta\/[A-Z][A-Z0-9_]{0,19}\/issuetypes$/u, query: ["startAt", "maxResults"] },
  { pattern: /^\/rest\/api\/3\/issue\/[A-Z][A-Z0-9_]{0,19}-\d+$/u, query: ["fields"] },
  { pattern: /^\/rest\/api\/3\/issue\/[A-Z][A-Z0-9_]{0,19}-\d+\/assignee$/u, query: [] },
  { pattern: /^\/rest\/api\/3\/issueLinkType$/u, query: [] },
  { pattern: /^\/rest\/api\/3\/changelog\/bulkfetch$/u, query: [] },
  { pattern: /^\/rest\/api\/3\/issue$/u, query: [] },
  { pattern: /^\/rest\/api\/3\/issueLink$/u, query: [] }
];

export function validateJiraRoutePath(path) {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//") ||
      path.includes("\\") || path.includes("#") ||
      /[\u0000-\u001f\u007f]/u.test(path)) {
    throw new TypeError("Jira API path must be a safe relative route.");
  }

  let parsed;
  try {
    parsed = new URL(path, "https://forge-route.invalid");
  } catch {
    throw new TypeError("Jira API path is malformed.");
  }

  if (parsed.origin !== "https://forge-route.invalid" || parsed.hash) {
    throw new TypeError("Jira API path must remain on the Jira REST API origin.");
  }

  const rule = TRUSTED_JIRA_ROUTE_RULES.find((candidate) => candidate.pattern.test(parsed.pathname));
  if (!rule) {
    throw new TypeError("Jira API path is not an approved EFO endpoint.");
  }

  const seenParameters = new Set();
  for (const [name] of parsed.searchParams) {
    if (!rule.query.includes(name) || seenParameters.has(name)) {
      throw new TypeError("Jira API path contains an unapproved or repeated query parameter.");
    }
    seenParameters.add(name);
  }

  for (const name of ["startAt", "maxResults"]) {
    if (seenParameters.has(name)) {
      const value = parsed.searchParams.get(name);
      if (!/^\d+$/u.test(value) || !Number.isSafeInteger(Number(value))) {
        throw new TypeError("Jira pagination parameters must be non-negative integers.");
      }
    }
  }

  if (seenParameters.has("maxResults")) {
    const maxResults = Number(parsed.searchParams.get("maxResults"));
    if (maxResults < 1 || maxResults > MAX_ASSIGNABLE_USERS) {
      throw new TypeError("Jira maxResults is outside the supported EFO limit.");
    }
  }

  if (seenParameters.has("orderBy") && parsed.searchParams.get("orderBy") !== "key") {
    throw new TypeError("Jira project ordering is not approved.");
  }

  if (seenParameters.has("projectKeys") &&
      !PROJECT_KEY_PATTERN.test(parsed.searchParams.get("projectKeys"))) {
    throw new TypeError("Jira projectKeys must contain one validated project key.");
  }

  if (seenParameters.has("fields") &&
      !["key", "issuelinks"].includes(parsed.searchParams.get("fields"))) {
    throw new TypeError("Jira issue fields selection is not approved.");
  }

  return path;
}


function requireObject(value, name) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError(`${name} must be an object.`);
  }
}

function requireString(value, name) {
  if (typeof value !== "string" || !value.trim()) {
    throw new TypeError(`${name} must be a non-empty string.`);
  }
  return value.trim();
}

function requireProjectKey(value, name = "projectKey") {
  const key = requireString(value, name);
  if (!PROJECT_KEY_PATTERN.test(key)) {
    throw new TypeError(`${name} is not a valid Jira project key.`);
  }
  return key;
}

function requireIssueKey(value, name = "issueKey") {
  const key = requireString(value, name);
  if (!ISSUE_KEY_PATTERN.test(key)) {
    throw new TypeError(`${name} is not a valid Jira issue key.`);
  }
  return key;
}

function parseRetryAfter(headers) {
  const value = headers?.get?.("Retry-After");
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds);
  const date = Date.parse(value);
  if (Number.isNaN(date)) return null;
  return Math.max(0, (date - Date.now()) / 1000);
}

function errorCodeForStatus(status) {
  if (status === 400) return "jira_invalid_request";
  if (status === 401) return "jira_authentication_required";
  if (status === 403) return "jira_permission_denied";
  if (status === 404) return "jira_resource_not_found";
  if (status === 429) return "jira_rate_limited";
  if (status >= 500) return "jira_service_error";
  return "jira_request_failed";
}

function readErrorMessage(payload, fallback) {
  const messages = [];
  if (Array.isArray(payload?.errorMessages)) messages.push(...payload.errorMessages);
  if (payload?.message) messages.push(payload.message);
  if (payload?.errors && typeof payload.errors === "object") {
    messages.push(...Object.values(payload.errors).filter((value) => typeof value === "string"));
  }
  return messages.length ? messages.join(" ") : fallback;
}

function createJiraError(status, message, retryAfterSeconds = null) {
  const error = new Error(message);
  error.name = "JiraAdapterError";
  error.status = status;
  error.code = errorCodeForStatus(status);
  error.retryAfterSeconds = retryAfterSeconds;
  return error;
}

function createVisibilityCheckError(status, code = "jira_visibility_check_failed") {
  const error = new Error("Jira issue visibility could not be verified for the current user.");
  error.name = "JiraVisibilityCheckError";
  if (Number.isInteger(status)) error.status = status;
  error.code = code;
  return error;
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function flattenAdf(value) {
  if (typeof value === "string") return value.trim();
  if (!value || typeof value !== "object") return "";

  const parts = [];
  const blockTypes = new Set([
    "paragraph",
    "heading",
    "blockquote",
    "codeBlock",
    "listItem",
    "tableRow",
    "tableCell",
    "tableHeader"
  ]);

  function visit(node) {
    if (!node || typeof node !== "object") return;
    if (node.type === "text" && typeof node.text === "string") {
      parts.push(node.text);
      return;
    }
    if (node.type === "hardBreak") {
      parts.push("\n");
      return;
    }
    if (Array.isArray(node.content)) {
      for (const child of node.content) visit(child);
    }
    if (blockTypes.has(node.type)) parts.push("\n");
  }

  visit(value);
  return parts.join("")
    .replace(/[\t ]+\n/gu, "\n")
    .replace(/\n{3,}/gu, "\n\n")
    .trim();
}

function linkedProjectKey(linkedIssue) {
  const explicitKey = linkedIssue?.fields?.project?.key;
  if (typeof explicitKey === "string" && explicitKey) return explicitKey;
  const key = linkedIssue?.key;
  if (typeof key !== "string") return null;
  return key.slice(0, key.lastIndexOf("-"));
}

export function normalizeIssue(issue, allowedLinkedProjectKeys) {
  const fields = issue?.fields ?? {};
  const projectKey = fields.project?.key ?? issue?.key?.split("-")[0] ?? "";
  const issueLinks = [];

  for (const link of Array.isArray(fields.issuelinks) ? fields.issuelinks : []) {
    const linkedIssue = link.inwardIssue ?? link.outwardIssue;
    const linkedKey = linkedIssue?.key;
    const linkedProject = linkedProjectKey(linkedIssue);
    if (!linkedKey || !allowedLinkedProjectKeys.has(linkedProject)) continue;

    issueLinks.push({
      issueKey: linkedKey,
      linkType: link.type?.name ?? link.type?.outward ?? link.type?.inward ?? null
    });
  }

  return {
    id: issue?.id == null ? "" : String(issue.id),
    key: typeof issue?.key === "string" ? issue.key : "",
    projectKey,
    summary: typeof fields.summary === "string" ? fields.summary : "",
    description: flattenAdf(fields.description),
    priority: fields.priority?.name ?? null,
    labels: Array.isArray(fields.labels) ? fields.labels.filter((item) => typeof item === "string") : [],
    components: Array.isArray(fields.components)
      ? fields.components.map((component) => ({
          id: component?.id == null ? null : String(component.id),
          name: typeof component?.name === "string" ? component.name : ""
        }))
      : [],
    issueLinks,
    statusCategoryKey: fields.status?.statusCategory?.key ?? "indeterminate",
    resolution: fields.resolution?.name ?? null,
    assigneeAccountId: fields.assignee?.accountId ?? null,
    dueDate: fields.duedate ?? null,
    assignedAccountIds: [],
    assignmentHistory: []
  };
}

function addUniqueWarning(warnings, message) {
  if (message && !warnings.includes(message)) warnings.push(message);
}

function issueMaterialSignature(issue, rawIssue) {
  const sortJson = (values) => values.sort((left, right) =>
    JSON.stringify(left).localeCompare(JSON.stringify(right))
  );
  return JSON.stringify({
    id: issue.id,
    key: issue.key,
    projectKey: issue.projectKey,
    summary: issue.summary,
    description: issue.description,
    priority: issue.priority,
    labels: [...issue.labels].sort(),
    components: sortJson(issue.components.map((component) => ({
      id: component.id,
      name: component.name
    }))),
    issueLinks: sortJson((rawIssue.fields.issuelinks ?? []).map((link) => ({
      type: link.type.name,
      inwardIssueKey: link.inwardIssue?.key ?? null,
      outwardIssueKey: link.outwardIssue?.key ?? null
    }))),
    statusCategoryKey: issue.statusCategoryKey,
    resolution: issue.resolution,
    assigneeAccountId: issue.assigneeAccountId,
    dueDate: issue.dueDate
  });
}

function normalizeChangelogTimestamp(value) {
  let date;
  if (typeof value === "number" && Number.isFinite(value)) {
    date = new Date(Math.abs(value) < 1e12 ? value * 1000 : value);
  } else if (typeof value === "string" && value.trim()) {
    const text = value.trim();
    if (/^-?\d+(?:\.\d+)?$/u.test(text)) {
      const numeric = Number(text);
      date = new Date(Math.abs(numeric) < 1e12 ? numeric * 1000 : numeric);
    } else {
      date = new Date(text);
    }
  }
  return date && Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

function validateIssueLinkSnapshot(issue, projectKey, { requireIssueLinks = true } = {}) {
  if (!issue || typeof issue !== "object" || Array.isArray(issue) ||
      issue.id == null || !String(issue.id).trim() ||
      typeof issue.key !== "string" || !ISSUE_KEY_PATTERN.test(issue.key)) {
    throw createJiraError(502, `Jira returned a malformed issue result for ${projectKey}.`);
  }
  const fields = issue.fields;
  if (!fields || typeof fields !== "object" || Array.isArray(fields)) {
    throw createJiraError(502, `Jira returned malformed fields for ${issue.key}.`);
  }
  if (!requireIssueLinks) return;
  if (!Object.hasOwn(fields, "issuelinks") || !Array.isArray(fields.issuelinks)) {
    throw createJiraError(502, `Jira did not return a verifiable issuelinks array for ${issue.key}.`);
  }
  for (const link of fields.issuelinks) {
    const inwardKey = link?.inwardIssue?.key;
    const outwardKey = link?.outwardIssue?.key;
    const hasInwardIssue = typeof inwardKey === "string" && ISSUE_KEY_PATTERN.test(inwardKey);
    const hasOutwardIssue = typeof outwardKey === "string" && ISSUE_KEY_PATTERN.test(outwardKey);
    if (!link || typeof link !== "object" || Array.isArray(link) ||
        typeof link.type?.name !== "string" || !link.type.name.trim() ||
        hasInwardIssue === hasOutwardIssue) {
      throw createJiraError(502, `Jira returned malformed issue-link data for ${issue.key}.`);
    }
  }
}

function matchesEngineeringOutwardCustomerInward(link, engineeringKey, customerKey) {
  const inwardKey = link.inwardIssue?.key;
  const outwardKey = link.outwardIssue?.key;
  if (typeof inwardKey === "string" && typeof outwardKey === "string") {
    return outwardKey === engineeringKey && inwardKey === customerKey;
  }
  // Jira's issue-link preflight returns the linked counterpart relative to
  // the queried engineering issue. An inward counterpart is therefore the
  // requested engineering-outward/customer-inward direction.
  return typeof inwardKey === "string" && inwardKey === customerKey && outwardKey == null;
}

function makeMarkerLabel(marker) {
  const raw = requireString(marker, "idempotencyMarker");
  const safe = raw.toLowerCase().replace(/[^a-z0-9-]+/gu, "-").replace(/^-+|-+$/gu, "");
  const label = `efo-${safe}`.slice(0, 240);
  if (label === "efo-") throw new TypeError("idempotencyMarker must contain letters or numbers.");
  return label;
}

function formatBrowseUrl(self, key) {
  if (typeof self !== "string" || !self) return null;
  try {
    const url = new URL(self);
    url.pathname = `/browse/${encodeURIComponent(key)}`;
    url.search = "";
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

function normalizeUser(user) {
  if (!user || typeof user.accountId !== "string" || !user.accountId || typeof user.displayName !== "string") {
    return null;
  }
  return {
    accountId: user.accountId,
    displayName: user.displayName,
    active: user.active === true
  };
}

export function createJiraAdapter(requestJira, options = {}) {
  if (typeof requestJira !== "function") {
    throw new TypeError("requestJira must be a function.");
  }

  const retryDelayMs = Number.isInteger(options.retryDelayMs) ? options.retryDelayMs : 250;

  async function requestJson(path, requestOptions = {}, settings = {}) {
    validateJiraRoutePath(path);
    const retryable = settings.retryable === true;
    let attempt = 0;

    while (true) {
      let response;
      try {
        response = await requestJira(path, requestOptions);
      } catch (cause) {
        if (retryable && attempt === 0) {
          attempt += 1;
          await wait(retryDelayMs);
          continue;
        }
        const error = new Error(`Jira request failed before a response was received: ${cause?.message ?? String(cause)}`);
        error.name = "JiraAdapterNetworkError";
        error.code = "jira_network_error";
        error.outcomeUnknown = requestOptions.method === "POST" && path === "/rest/api/3/issue";
        error.reconciliationRequired = false;
        throw error;
      }

      if (response.status === 204) {
        return settings.includeStatus ? { status: response.status, body: null } : null;
      }
      if (response.ok) {
        let bodyText = "";
        try {
          bodyText = await response.text();
        } catch {
          const error = createJiraError(response.status, "Jira response body could not be read.");
          error.outcomeUnknown = requestOptions.method === "POST" && path === "/rest/api/3/issue";
          error.reconciliationRequired = false;
          throw error;
        }
        if (!bodyText.trim()) {
          return settings.includeStatus
            ? { status: response.status, body: null }
            : null;
        }
        try {
          const body = JSON.parse(bodyText);
          return settings.includeStatus
            ? { status: response.status, body }
            : body;
        } catch {
          const error = createJiraError(response.status, "Jira returned an invalid JSON response.");
          error.outcomeUnknown = requestOptions.method === "POST" && path === "/rest/api/3/issue";
          error.reconciliationRequired = false;
          throw error;
        }
      }

      let payload = null;
      let rawText = "";
      try {
        rawText = await response.text();
        payload = rawText ? JSON.parse(rawText) : null;
      } catch {
        payload = null;
      }
      const retryAfterSeconds = parseRetryAfter(response.headers);
      const status = response.status;
      const shouldRetryRateLimit = retryable && status === 429 && attempt === 0 &&
        retryAfterSeconds !== null && retryAfterSeconds <= 1;
      const shouldRetryServer = retryable && status >= 500 && attempt === 0;
      if (shouldRetryRateLimit || shouldRetryServer) {
        attempt += 1;
        await wait(shouldRetryRateLimit ? Math.ceil(retryAfterSeconds * 1000) : retryDelayMs);
        continue;
      }

      const fallback = response.statusText || rawText.slice(0, 300) || "Jira request failed.";
      const error = createJiraError(status, readErrorMessage(payload, fallback), retryAfterSeconds);
      error.outcomeUnknown = requestOptions.method === "POST" &&
        path === "/rest/api/3/issue" && (status === 408 || status >= 500);
      error.reconciliationRequired = false;
      throw error;
    }
  }

  async function checkEngineeringIssueVisibility({ issueKey } = {}) {
    const key = requireIssueKey(issueKey);
    let result;

    try {
      result = await requestJson(
        `/rest/api/3/issue/${encodeURIComponent(key)}?fields=key`,
        { method: "GET", headers: { Accept: "application/json" } },
        { includeStatus: true }
      );
    } catch (error) {
      if (error?.status === 403 || error?.status === 404) {
        return { visible: false, status: error.status };
      }
      const code = error?.status === 200
        ? "jira_visibility_invalid_response"
        : error?.code;
      throw createVisibilityCheckError(error?.status, code);
    }

    if (result?.status !== 200) {
      throw createVisibilityCheckError(
        result?.status,
        "jira_visibility_unexpected_status"
      );
    }
    if (!result.body || typeof result.body !== "object" ||
        Array.isArray(result.body) || result.body.key !== key) {
      throw createVisibilityCheckError(502, "jira_visibility_invalid_response");
    }

    return { visible: true };
  }

  async function searchIssues(jql, settings = {}) {
    const issues = [];
    const seenTokens = new Set();
    let nextPageToken = null;
    let truncated = false;
    let pagesFetched = 0;

    do {
      const body = {
        jql,
        maxResults: PAGE_SIZE,
        fields: settings.fields ?? ENGINEERING_ISSUE_FIELDS
      };
      if (nextPageToken) body.nextPageToken = nextPageToken;

      const result = await requestJson("/rest/api/3/search/jql", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      }, { retryable: true });

      if (!result || !Array.isArray(result.issues)) {
        throw createJiraError(502, "Jira search returned an invalid response.");
      }
      const pageIssues = result.issues;
      issues.push(...pageIssues);
      pagesFetched += 1;

      const returnedToken = typeof result?.nextPageToken === "string" && result.nextPageToken
        ? result.nextPageToken
        : null;
      if (!returnedToken) {
        nextPageToken = null;
        break;
      }
      if (seenTokens.has(returnedToken)) {
        truncated = true;
        addUniqueWarning(settings.warnings, `Jira repeated a search pagination token for ${settings.projectKey ?? "the selected project"}.`);
        nextPageToken = null;
        break;
      }
      seenTokens.add(returnedToken);
      if (pagesFetched >= MAX_PAGES_PER_SEARCH || issues.length >= MAX_ISSUES_PER_PROJECT) {
        truncated = true;
        nextPageToken = null;
        break;
      }
      nextPageToken = returnedToken;
    } while (nextPageToken);

    return { issues, truncated, pagesFetched };
  }

  async function searchProjects(
    projectKeys,
    makeJql,
    allowedLinkedProjectKeys,
    warnings,
    fields,
    { requireIssueLinks = true } = {}
  ) {
    const issues = [];
    const failedProjectKeys = [];
    let truncated = false;

    for (const projectKey of projectKeys) {
      try {
        const result = await searchIssues(makeJql(projectKey), {
          projectKey,
          warnings,
          fields
        });
        const normalizedByKey = new Map();
        const conflictingIssueKeys = new Set();
        for (const rawIssue of result.issues) {
          validateIssueLinkSnapshot(rawIssue, projectKey, { requireIssueLinks });
          const normalized = normalizeIssue(rawIssue, allowedLinkedProjectKeys);
          const signature = issueMaterialSignature(normalized, rawIssue);
          const previous = normalizedByKey.get(normalized.key);
          if (!previous) {
            if (!conflictingIssueKeys.has(normalized.key)) {
              normalizedByKey.set(normalized.key, { issue: normalized, signature });
            }
            continue;
          }
          if (previous.signature !== signature) {
            normalizedByKey.delete(normalized.key);
            conflictingIssueKeys.add(normalized.key);
            addUniqueWarning(
              warnings,
              `${projectKey}: Jira returned duplicate issue key ${normalized.key} with conflicting material fields across search pages. The conflicting issue was excluded and this source is incomplete.`
            );
          }
        }
        if (conflictingIssueKeys.size > 0) failedProjectKeys.push(projectKey);
        issues.push(...[...normalizedByKey.values()].map(({ issue }) => issue));
        if (result.truncated) {
          truncated = true;
          addUniqueWarning(warnings, `${projectKey} reached the ${MAX_ISSUES_PER_PROJECT}-issue retrieval limit for one data source.`);
        }
      } catch (error) {
        // A failed page, transport, authentication/permission response, or
        // malformed Jira payload is never equivalent to a successful empty search.
        failedProjectKeys.push(projectKey);
        addUniqueWarning(warnings, `${projectKey}: ${error?.message ?? String(error)}`);
      }
    }

    return { issues, failedProjectKeys, truncated };
  }

  async function listProjects({ query } = {}) {
    const params = new URLSearchParams({ startAt: "0", maxResults: "50", orderBy: "key" });
    if (typeof query === "string" && query.trim()) params.set("query", query.trim());
    const result = await requestJson(`/rest/api/3/project/search?${params.toString()}`, {
      headers: { Accept: "application/json" }
    }, { retryable: true });
    if (!result || !Array.isArray(result.values)) {
      throw createJiraError(502, "Jira project search returned an invalid response.");
    }
    const projects = result.values;
    return {
      projects: projects.map((project) => ({
        id: String(project.id),
        key: project.key,
        name: project.name,
        projectTypeKey: project.projectTypeKey ?? null
      })).filter((project) => project.id && project.key && project.name)
    };
  }

  async function listAssignableUsers({ projectKey, query } = {}) {
    const key = requireProjectKey(projectKey);
    const params = new URLSearchParams({
      projectKeys: key,
      startAt: "0",
      maxResults: String(MAX_ASSIGNABLE_USERS)
    });
    if (typeof query === "string" && query.trim()) params.set("query", query.trim());

    const result = await requestJson(`/rest/api/3/user/assignable/multiProjectSearch?${params.toString()}`, {
      headers: { Accept: "application/json" }
    }, { retryable: true });
    if (!Array.isArray(result)) {
      throw createJiraError(502, "Jira assignable-user search returned an invalid response.");
    }
    const truncated = result.length >= MAX_ASSIGNABLE_USERS;
    const warnings = [
      `Jira's assignable-user search examines only the first ${MAX_ASSIGNABLE_USERS} directory users and does not return a total. A response below this limit does not establish that every assignable user was returned. Use query to narrow the search when looking for a specific developer.`
    ];
    if (truncated) {
      warnings.push(
        `Assignable-user lookup returned ${MAX_ASSIGNABLE_USERS} users. Additional matching users may be omitted.`
      );
    }
    return {
      users: result.map(normalizeUser).filter((user) => user && user.active),
      truncated,
      warnings
    };
  }

  async function listIssueTypes({ projectKey } = {}) {
    const key = requireProjectKey(projectKey);
    const issueTypes = [];
    let startAt = 0;
    let truncated = false;
    const pageSize = 50;

    for (let page = 0; page < 2; page += 1) {
      const params = new URLSearchParams({
        startAt: String(startAt),
        maxResults: String(pageSize)
      });
      const result = await requestJson(
        `/rest/api/3/issue/createmeta/${encodeURIComponent(key)}/issuetypes?${params.toString()}`,
        { headers: { Accept: "application/json" } },
        { retryable: true }
      );
      const pageTypes = Array.isArray(result?.values)
        ? result.values
        : Array.isArray(result?.issueTypes) ? result.issueTypes : null;
      if (!pageTypes) {
        throw createJiraError(502, "Jira issue-type metadata returned an invalid response.");
      }
      issueTypes.push(...pageTypes);
      const total = Number.isInteger(result.total) ? result.total : null;
      startAt += pageTypes.length;
      if (total !== null && startAt >= total) break;
      if (pageTypes.length < pageSize) break;
      if (page === 1) truncated = true;
    }

    return {
      issueTypes: issueTypes
        .filter((type) => type && type.subtask !== true)
        .map((type) => ({
          id: String(type.id),
          name: String(type.name ?? ""),
          description: typeof type.description === "string" ? type.description : ""
        }))
        .filter((type) => type.id && type.name),
      truncated,
      warnings: truncated ? ["Issue-type metadata reached the 100-type limit."] : []
    };
  }

  async function listIssueLinkTypes() {
    const result = await requestJson("/rest/api/3/issueLinkType", {
      headers: { Accept: "application/json" }
    }, { retryable: true });
    const linkTypes = Array.isArray(result?.issueLinkTypes)
      ? result.issueLinkTypes
      : Array.isArray(result) ? result : null;
    if (!linkTypes) {
      throw createJiraError(502, "Jira issue-link-type search returned an invalid response.");
    }
    return {
      linkTypes: linkTypes.map((type) => ({
        id: type.id == null ? null : String(type.id),
        name: type.name ?? "",
        inward: type.inward ?? "",
        outward: type.outward ?? ""
      })).filter((type) => type.name)
    };
  }

  async function fetchAssignmentHistory(historicalIssues, warnings) {
    const issuesById = new Map(historicalIssues.map((issue) => [issue.id, issue]));
    let truncated = false;

    if (historicalIssues.length === 0) {
      return { issueCount: 0, truncated: false };
    }

    const issueIds = historicalIssues.map((issue) => issue.id).filter(Boolean);
    if (issueIds.length !== historicalIssues.length) {
      truncated = true;
      addUniqueWarning(warnings, "One or more historical Jira issues did not include an issue ID; assignment history is incomplete.");
    }
    if (issueIds.length === 0) {
      addUniqueWarning(warnings, "No Jira issue IDs were available for assignment-history retrieval.");
      return { issueCount: historicalIssues.length, truncated: true };
    }

    for (let offset = 0; offset < issueIds.length; offset += 1000) {
      const batch = issueIds.slice(offset, offset + 1000);
      let nextPageToken = null;
      const seenTokens = new Set();
      let pageCount = 0;

      do {
        const body = {
          issueIdsOrKeys: batch,
          fieldIds: ["assignee"],
          maxResults: HISTORY_PAGE_SIZE
        };
        if (nextPageToken) body.nextPageToken = nextPageToken;

        try {
          const result = await requestJson("/rest/api/3/changelog/bulkfetch", {
            method: "POST",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
          }, { retryable: true });

          if (!Array.isArray(result?.issueChangeLogs)) {
            throw createJiraError(502, "Jira changelog search returned an invalid response.");
          }
          const issueChangeLogs = result.issueChangeLogs;
          for (const issueLog of issueChangeLogs) {
            if (!issueLog || typeof issueLog !== "object" || Array.isArray(issueLog) ||
                issueLog.issueId == null || !String(issueLog.issueId).trim()) {
              truncated = true;
              addUniqueWarning(warnings, "Jira returned a malformed issue changelog record. Assignment history is incomplete.");
              continue;
            }
            const issue = issuesById.get(String(issueLog.issueId));
            if (!issue) {
              truncated = true;
              addUniqueWarning(warnings, "Jira returned a changelog for an issue outside the requested history set. Assignment history is incomplete.");
              continue;
            }
            const histories = Array.isArray(issueLog.changeHistories)
              ? issueLog.changeHistories
              : Array.isArray(issueLog.values) ? issueLog.values : null;
            if (!histories) {
              truncated = true;
              addUniqueWarning(warnings, `Jira returned malformed changelog history for ${issue.key}. Assignment history is incomplete.`);
              continue;
            }
            for (const history of histories) {
              if (!history || typeof history !== "object" || Array.isArray(history) ||
                  !Array.isArray(history.items)) {
                truncated = true;
                addUniqueWarning(warnings, `Jira returned malformed changelog items for ${issue.key}. Assignment history is incomplete.`);
                continue;
              }
              const created = normalizeChangelogTimestamp(history.created);
              for (const item of history.items) {
                if (!item || typeof item !== "object" || Array.isArray(item) ||
                    typeof item.field !== "string") {
                  truncated = true;
                  addUniqueWarning(warnings, `Jira returned a malformed changelog item for ${issue.key}. Assignment history is incomplete.`);
                  continue;
                }
                if (item.field !== "assignee") continue;
                if (!created) {
                  truncated = true;
                  addUniqueWarning(warnings, `Jira returned an invalid assignee-change timestamp for ${issue.key}. Assignment history is incomplete.`);
                  continue;
                }
                if ([item.from, item.to].some(value => value != null && typeof value !== "string")) {
                  truncated = true;
                  addUniqueWarning(warnings, `Jira returned a malformed assignee change for ${issue.key}. Assignment history is incomplete.`);
                }
                const accountIds = new Set([item.from, item.to].filter(value => typeof value === "string" && value));
                for (const accountId of accountIds) {
                  issue.assignmentHistory.push({ accountId, assignedAt: created });
                }
              }
            }
          }

          pageCount += 1;
          const returnedToken = typeof result?.nextPageToken === "string" && result.nextPageToken
            ? result.nextPageToken
            : null;
          if (!returnedToken) {
            nextPageToken = null;
            break;
          }
          if (seenTokens.has(returnedToken)) {
            truncated = true;
            addUniqueWarning(warnings, "Jira repeated a changelog pagination token. Assignment history is incomplete.");
            nextPageToken = null;
            break;
          }
          seenTokens.add(returnedToken);
          if (pageCount >= MAX_HISTORY_PAGES) {
            truncated = true;
            addUniqueWarning(warnings, `Assignment history reached the ${MAX_HISTORY_PAGES}-page limit.`);
            nextPageToken = null;
            break;
          }
          nextPageToken = returnedToken;
        } catch (error) {
          truncated = true;
          addUniqueWarning(warnings, `Assignment history could not be retrieved: ${error.message}`);
          nextPageToken = null;
          break;
        }
      } while (nextPageToken);
    }

    for (const issue of historicalIssues) {
      const unique = new Map();
      for (const item of issue.assignmentHistory) {
        unique.set(`${item.accountId}|${item.assignedAt}`, item);
      }
      issue.assignmentHistory = [...unique.values()].sort((a, b) => a.assignedAt.localeCompare(b.assignedAt));
      issue.assignedAccountIds = [...new Set(issue.assignmentHistory.map((item) => item.accountId))];
    }

    return { issueCount: historicalIssues.length, truncated };
  }

  async function fetchDashboardIssues(scope) {
    requireObject(scope, "dashboard scope");
    const customerProjectKeys = Array.isArray(scope.customerProjectKeys)
      ? scope.customerProjectKeys.map((key, index) => requireProjectKey(key, `customerProjectKeys[${index}]`))
      : [];
    const engineeringProjectKeys = Array.isArray(scope.engineeringProjectKeys)
      ? scope.engineeringProjectKeys.map((key, index) => requireProjectKey(key, `engineeringProjectKeys[${index}]`))
      : [];
    if (!customerProjectKeys.length || !engineeringProjectKeys.length) {
      throw new TypeError("customerProjectKeys and engineeringProjectKeys must both contain at least one project.");
    }
    if (new Set(customerProjectKeys).size !== customerProjectKeys.length ||
        new Set(engineeringProjectKeys).size !== engineeringProjectKeys.length) {
      throw new TypeError("Project key selections must not contain duplicates.");
    }
    if (customerProjectKeys.some((key) => engineeringProjectKeys.includes(key))) {
      throw new TypeError("Customer and engineering project selections must not overlap.");
    }
    const targetProjectKey = requireProjectKey(scope.targetProjectKey, "targetProjectKey");
    if (!engineeringProjectKeys.includes(targetProjectKey)) {
      throw new TypeError("targetProjectKey must be one of engineeringProjectKeys.");
    }
    const lookbackDays = scope.lookbackDays;
    if (!Number.isInteger(lookbackDays) || lookbackDays < 1 || lookbackDays > 365) {
      throw new TypeError("lookbackDays must be an integer between 1 and 365.");
    }
    if (customerProjectKeys.length + engineeringProjectKeys.length > MAX_PROJECTS_PER_RUN) {
      throw new RangeError(`Select no more than ${MAX_PROJECTS_PER_RUN} projects in one analysis to stay within the Forge request budget.`);
    }

    const warnings = ["Results include only Jira issues and users visible to the current user. Issue-level security may hide additional records."];
    const customerScope = new Set(customerProjectKeys);
    const engineeringScope = new Set(engineeringProjectKeys);

    const customer = await searchProjects(
      customerProjectKeys,
      (key) => `project = ${key} AND created >= -${lookbackDays}d ORDER BY created DESC`,
      engineeringScope,
      warnings,
      CUSTOMER_ISSUE_FIELDS
    );
    const engineering = await searchProjects(
      engineeringProjectKeys,
      (key) => `project = ${key} AND (resolution IS EMPTY OR resolved >= -${lookbackDays}d) ORDER BY updated DESC`,
      customerScope,
      warnings,
      ENGINEERING_ISSUE_FIELDS
    );
    const historical = await searchProjects(
      engineeringProjectKeys,
      (key) => `project = ${key} AND resolution IS NOT EMPTY AND resolved >= -${HISTORICAL_WINDOW_DAYS}d ORDER BY resolved DESC`,
      customerScope,
      warnings,
      HISTORICAL_ISSUE_FIELDS
    );
    const activeWork = await searchProjects(
      engineeringProjectKeys,
      (key) => `project = ${key} AND resolution IS EMPTY AND statusCategory != Done AND assignee IS NOT EMPTY ORDER BY updated DESC`,
      customerScope,
      warnings,
      ACTIVE_WORK_ISSUE_FIELDS,
      { requireIssueLinks: false }
    );

    const historyResult = await fetchAssignmentHistory(historical.issues, warnings);
    let developers = [];
    try {
      const params = new URLSearchParams({
        projectKeys: targetProjectKey,
        startAt: "0",
        maxResults: String(MAX_ASSIGNABLE_USERS)
      });
      const assignableResult = await requestJson(`/rest/api/3/user/assignable/multiProjectSearch?${params.toString()}`, {
        headers: { Accept: "application/json" }
      }, { retryable: true });
      if (!Array.isArray(assignableResult)) {
        throw createJiraError(502, "Jira assignable-user search returned an invalid response.");
      }
      const historyAccountIds = new Set(
        historical.issues.flatMap((issue) => issue.assignmentHistory.map((item) => item.accountId))
      );
      developers = assignableResult
        .map(normalizeUser)
        .filter((user) => user && user.active && historyAccountIds.has(user.accountId))
        .map(({ accountId, displayName }) => ({ accountId, displayName }));
      addUniqueWarning(
        warnings,
        `Jira's assignable-user search examines only the first ${MAX_ASSIGNABLE_USERS} directory users and does not return a total. The eligible developer list may omit additional users.`
      );
      if (Array.isArray(assignableResult) && assignableResult.length >= MAX_ASSIGNABLE_USERS) {
        addUniqueWarning(
          warnings,
          `Assignable-user lookup reached Jira's ${MAX_ASSIGNABLE_USERS}-user limit. Some eligible developers may be omitted.`
        );
        historyResult.truncated = true;
      }
    } catch (error) {
      addUniqueWarning(warnings, `Assignable developers could not be verified in ${targetProjectKey}: ${error.message}`);
      historyResult.truncated = true;
    }

    const customerFailed = customer.failedProjectKeys.length > 0;
    const engineeringFailed = engineering.failedProjectKeys.length > 0;
    const historyFailed = historical.failedProjectKeys.length > 0;
    const activeWorkFailed = activeWork.failedProjectKeys.length > 0;
    const customerTruncated = customer.truncated;
    const engineeringTruncated = engineering.truncated;
    const historyTruncated = historical.truncated || historyResult.truncated;
    const activeWorkTruncated = activeWork.truncated;
    const analysisComplete = !customerFailed && !engineeringFailed && !historyFailed && !activeWorkFailed &&
      !customerTruncated && !engineeringTruncated && !historyTruncated && !activeWorkTruncated;

    const allWarnings = [...warnings];
    return {
      customerIssues: customer.issues,
      engineeringIssues: engineering.issues,
      historicalIssues: historical.issues,
      activeWorkIssues: activeWork.issues,
      developers,
      coverage: {
        analysisComplete,
        customer: {
          fetchedCount: customer.issues.length,
          truncated: customerTruncated,
          failedProjectKeys: customer.failedProjectKeys
        },
        engineering: {
          fetchedCount: engineering.issues.length,
          truncated: engineeringTruncated,
          failedProjectKeys: engineering.failedProjectKeys
        },
        history: {
          issueCount: historyResult.issueCount,
          truncated: historyTruncated,
          warnings: warnings.filter((warning) => /history|assignable|changelog/iu.test(warning))
        },
        activeWork: {
          issueCount: activeWork.issues.length,
          truncated: activeWorkTruncated,
          warnings: warnings.filter((warning) => /active|work|retrieval limit/iu.test(warning))
        },
        warnings: allWarnings
      }
    };
  }

  async function findIssueByMarker(projectKey, markerLabel) {
    const safeLabel = markerLabel.replace(/\\/gu, "\\\\").replace(/"/gu, "\\\"");
    const jql = `project = ${projectKey} AND labels = "${safeLabel}" ORDER BY created DESC`;
    const result = await requestJson("/rest/api/3/search/jql", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        jql,
        maxResults: 2,
        fields: ["summary", "project", "assignee", "created"]
      })
    }, { retryable: true });
    if (!Array.isArray(result?.issues)) {
      throw createJiraError(502, "Jira idempotency-marker search returned an invalid response.");
    }
    return result.issues;
  }

  async function reconcileEngineeringIssue({ projectKey, idempotencyMarker } = {}) {
    const key = requireProjectKey(projectKey);
    const markerLabel = makeMarkerLabel(idempotencyMarker);
    let matches;
    try {
      matches = await findIssueByMarker(key, markerLabel);
    } catch (error) {
      return {
        status: "inconclusive",
        code: error.code ?? "jira_marker_search_inconclusive",
        message: "Jira's idempotency marker could not be checked: " + error.message
      };
    }

    if (matches.length > 1) {
      return {
        status: "inconclusive",
        code: "jira_duplicate_marker",
        message: "Multiple Jira issues carry the same idempotency marker. Manual duplicate reconciliation is required."
      };
    }
    if (matches.length === 0) {
      return {
        status: "inconclusive",
        code: "jira_marker_not_visible",
        message: "No issue with the marker is visible yet. Jira JQL search is eventually consistent; an empty search does not prove that the original create failed. No new issue was created."
      };
    }

    const issue = matches[0];
    if (typeof issue?.key !== "string" || !issue.key) {
      return {
        status: "inconclusive",
        code: "jira_marker_result_invalid",
        message: "Jira returned a marker match without a valid issue key. Manual reconciliation is required."
      };
    }

    return {
      status: "found",
      issue: {
        id: issue.id == null ? null : String(issue.id),
        key: issue.key,
        self: issue.self ?? null,
        issueUrl: formatBrowseUrl(issue.self, issue.key),
        idempotencyMarker: markerLabel,
        reused: true
      }
    };
  }

  async function assignIssue({ issueKey, assigneeAccountId } = {}) {
    const key = requireIssueKey(issueKey);
    const accountId = requireString(assigneeAccountId, "assigneeAccountId");
    await requestJson(`/rest/api/3/issue/${encodeURIComponent(key)}/assignee`, {
      method: "PUT",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ accountId })
    }, { retryable: false });
    return { issueKey: key, assigneeAccountId: accountId, success: true };
  }

  async function createEngineeringIssue({
    projectKey,
    issueTypeId,
    summary,
    description,
    idempotencyMarker
  } = {}) {
    const key = requireProjectKey(projectKey);
    const typeId = requireString(issueTypeId, "issueTypeId");
    const issueSummary = requireString(summary, "summary");
    requireObject(description, "description");
    if (description.type !== "doc" || description.version !== 1 || !Array.isArray(description.content)) {
      throw new TypeError("description must be an Atlassian Document Format document.");
    }
    const markerLabel = makeMarkerLabel(idempotencyMarker);

    let existing = [];
    try {
      existing = await findIssueByMarker(key, markerLabel);
    } catch (error) {
      const lookupError = new Error("Could not check the issue idempotency marker before creation: " + error.message);
      lookupError.code = error.code ?? "jira_marker_search_inconclusive";
      lookupError.status = error.status;
      throw lookupError;
    }

    let issue;
    let reused = false;
    let createAttempted = false;
    if (existing.length > 1) {
      const error = new Error(
        "More than one Jira issue carries the idempotency marker " + markerLabel +
        ". Manual duplicate reconciliation is required; no new issue was created."
      );
      error.code = "jira_duplicate_marker";
      error.reconciliationRequired = true;
      throw error;
    }
    if (existing.length === 1) {
      issue = existing[0];
      reused = true;
    } else {
      createAttempted = true;
      issue = await requestJson("/rest/api/3/issue", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          fields: {
            project: { key },
            issuetype: { id: typeId },
            summary: issueSummary,
            description,
            labels: [markerLabel]
          }
        })
      }, { retryable: false });
    }

    if (!issue?.key) {
      const error = new Error("Jira did not return an issue key after issue creation or marker lookup.");
      error.outcomeUnknown = createAttempted;
      error.reconciliationRequired = false;
      error.code = "jira_create_response_missing_key";
      throw error;
    }

    return {
      id: issue.id == null ? null : String(issue.id),
      key: issue.key,
      self: issue.self ?? null,
      issueUrl: formatBrowseUrl(issue.self, issue.key),
      idempotencyMarker: markerLabel,
      reused
    };
  }

  async function linkCustomerIssues({ engineeringIssueKey, customerIssueKeys, linkTypeName } = {}) {
    const engineeringKey = requireIssueKey(engineeringIssueKey, "engineeringIssueKey");
    if (!Array.isArray(customerIssueKeys) || customerIssueKeys.length === 0) {
      throw new TypeError("customerIssueKeys must contain at least one issue key.");
    }
    const customerKeys = [...new Set(customerIssueKeys.map((key, index) =>
      requireIssueKey(key, `customerIssueKeys[${index}]`)
    ))];
    const requestedLinkType = requireString(linkTypeName, "linkTypeName");
    const results = [];

    let existingLinks;
    try {
      const currentIssue = await requestJson(
        `/rest/api/3/issue/${encodeURIComponent(engineeringKey)}?fields=issuelinks`,
        { headers: { Accept: "application/json" } },
        { retryable: true }
      );
      if (
        !currentIssue ||
        typeof currentIssue !== "object" ||
        Array.isArray(currentIssue) ||
        currentIssue.key !== engineeringKey ||
        !currentIssue.fields ||
        typeof currentIssue.fields !== "object" ||
        Array.isArray(currentIssue.fields) ||
        !Object.hasOwn(currentIssue.fields, "issuelinks") ||
        !Array.isArray(currentIssue.fields.issuelinks)
      ) {
        const error = createJiraError(
          502,
          `Jira did not return a verifiable issuelinks array for ${engineeringKey}. No customer issue links were created.`
        );
        error.code = "jira_link_preflight_invalid_response";
        throw error;
      }

      existingLinks = currentIssue.fields.issuelinks;
      const malformedLink = existingLinks.some((link) => {
        if (!link || typeof link !== "object" || Array.isArray(link)) return true;
        if (typeof link.type?.name !== "string" || !link.type.name.trim()) return true;

        const inwardKey = link.inwardIssue?.key;
        const outwardKey = link.outwardIssue?.key;
        const hasInwardIssue = link.inwardIssue != null;
        const hasOutwardIssue = link.outwardIssue != null;
        const hasInwardKey = typeof inwardKey === "string" && ISSUE_KEY_PATTERN.test(inwardKey);
        const hasOutwardKey = typeof outwardKey === "string" && ISSUE_KEY_PATTERN.test(outwardKey);

        // Jira commonly returns only the linked counterpart, but accept a
        // full two-endpoint representation so both ends can be checked.
        return (!hasInwardIssue && !hasOutwardIssue) ||
          (hasInwardIssue && !hasInwardKey) ||
          (hasOutwardIssue && !hasOutwardKey);
      });
      if (malformedLink) {
        const error = createJiraError(
          502,
          `Jira returned malformed issue-link data for ${engineeringKey}. No customer issue links were created.`
        );
        error.code = "jira_link_preflight_invalid_response";
        throw error;
      }
    } catch (error) {
      return customerKeys.map((customerIssueKey) => ({
        customerIssueKey,
        success: false,
        code: error.code ?? "jira_link_preflight_failed",
        message: `Existing links could not be checked safely: ${error.message}`
      }));
    }

    let selectedType;
    try {
      const { linkTypes } = await listIssueLinkTypes();
      selectedType = linkTypes.find((type) =>
        [type.name, type.inward, type.outward].some((value) =>
          typeof value === "string" && value.toLowerCase() === requestedLinkType.toLowerCase()
        )
      );
    } catch (error) {
      return customerKeys.map((customerIssueKey) => ({
        customerIssueKey,
        success: false,
        code: error.code ?? "jira_link_type_lookup_failed",
        message: error.message
      }));
    }

    if (!selectedType) {
      return customerKeys.map((customerIssueKey) => ({
        customerIssueKey,
        success: false,
        code: "jira_link_type_not_found",
        message: `The Jira site does not expose a link type matching "${requestedLinkType}".`
      }));
    }

    for (const customerIssueKey of customerKeys) {
      const alreadyLinked = existingLinks.some((link) =>
        link.type.name === selectedType.name &&
        matchesEngineeringOutwardCustomerInward(link, engineeringKey, customerIssueKey)
      );
      if (alreadyLinked) {
        results.push({ customerIssueKey, success: true, alreadyLinked: true });
        continue;
      }
      if (results.length >= MAX_LINKED_CUSTOMER_ISSUES) {
        results.push({
          customerIssueKey,
          success: false,
          code: "jira_link_limit_exceeded",
          message: `Only ${MAX_LINKED_CUSTOMER_ISSUES} customer issue links are processed in one request.`
        });
        continue;
      }
      try {
        await requestJson("/rest/api/3/issueLink", {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            type: { name: selectedType.name },
            outwardIssue: { key: engineeringKey },
            inwardIssue: { key: customerIssueKey }
          })
        }, { retryable: false });
        results.push({ customerIssueKey, success: true });
      } catch (error) {
        results.push({
          customerIssueKey,
          success: false,
          code: error.code ?? "jira_link_failed",
          message: error.message
        });
      }
    }

    return results;
  }

  return {
    checkEngineeringIssueVisibility,
    listProjects,
    listAssignableUsers,
    listIssueTypes,
    listIssueLinkTypes,
    fetchDashboardIssues,
    reconcileEngineeringIssue,
    createEngineeringIssue,
    assignIssue,
    linkCustomerIssues
  };
}