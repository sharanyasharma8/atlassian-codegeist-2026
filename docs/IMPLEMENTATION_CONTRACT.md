# Shared implementation contract

Status: proposed frozen interface for Account 1 integration

Owner: Architecture and integration

This contract is the source of truth for resolver names, payload shapes and normalized data exchanged by the Jira adapter, analysis engine and frontend. Workstream implementations may add private helpers, but must not rename these exports or change these public fields without approval from Account 1.

## Product boundary

Engineering Flow Orchestrator is a Jira Forge global page for engineering managers. It connects recurring customer-facing problems to current engineering work, shows the evidence behind uncovered problem clusters and recommends one primary owner per uncovered cluster. A manager can edit the recommendation and approve one linked engineering issue for each selected cluster.

The app does not create investigation, review or testing subtasks. Similarity scores are evidence for a possible match, not probabilities or confirmed relationships. A Jira link is a recorded relationship, not proof of resolution. Historical assignments are previous involvement, not expertise. Assigned issue counts are not capacity or availability.

## Module and runtime decisions

- Forge module: `jira:globalPage`. The experience spans multiple Jira projects, so a project page is too narrow.
- UI: Forge UI Kit using `render: native` and `@forge/react`.
- Backend: one `@forge/resolver` function module.
- Jira API: Jira REST API v3 through Forge's authenticated user context. Use `api.asUser().requestJira()` for reads and writes so project permissions and issue security are respected.
- Search: `POST /rest/api/3/search/jql` with `nextPageToken`. Do not use the older `/rest/api/3/search` endpoint, which is being removed.
- Changelog history: `POST /rest/api/3/changelog/bulkfetch`, filtering `fieldIds: ["assignee"]`, with pagination. This avoids one changelog request per issue.
- App state: Forge Key-Value Store for short-lived analysis snapshots and approval/idempotency records only. Do not store a second Jira database or persist full issue descriptions.
- Runtime: use the current recommended Forge runtime, `nodejs26.x`, when the app is registered and scaffolded. The repository currently has no Forge manifest or registered app ID to preserve.
- Scope: declare only the permissions actually used. The expected classic Jira scopes are `read:jira-work`, `write:jira-work`, and `read:jira-user`, plus Forge `storage:app` if KVS is used. Validate against the final API calls before deploying.

Forge user-led invocations have a 25-second maximum runtime. The Jira adapter must request only required fields, cap the records analysed per run, use bounded pagination and bulk changelog retrieval, and return explicit truncation/permission warnings. It must never silently present a partial result as complete.

## Repository ownership

| Path | Owner |
|---|---|
| `manifest.yml`, `package.json`, lockfile | Account 1 |
| `src/resolvers/index.js` | Account 1 |
| `src/shared/contracts.mjs` | Account 1 |
| `src/jira/adapter.js` | Jira adapter workstream |
| `src/engine/index.mjs` | Analysis engine workstream |
| `src/frontend/**` | Frontend workstream |
| `fixtures/**`, evaluation docs and judge/demo docs | Test and submission workstream |

Account 1 owns final integration and may request changes to workstream branches where their implementation does not meet this contract. Workstreams must not edit manifest, package configuration, resolver entry point or shared contracts.

## Public resolver API

The frontend calls only these resolver functions. It must not call Jira REST directly or import the Jira adapter or analysis engine.

### 1. `getProjectOptions`

Input:

```js
{ query?: string }
```

Output:

```js
{
  projects: [
    { id: "10001", key: "SUP", name: "Customer Support", projectTypeKey: "service_desk" }
  ]
}
```

Return only projects visible to the current user. Empty query returns a bounded set. Missing project access is not an application-wide failure.

### 2. `getAssignableUsers`

Input:

```js
{ projectKey: "ENG", query?: string }
```

Output:

```js
{
  users: [
    { accountId: "jira-account-id", displayName: "Developer Name", active: true }
  ],
  truncated: false,
  warnings: []
}
```

Users must be assignable in the specified destination project. Do not infer assignment eligibility from historical data. The adapter must not silently return an arbitrarily truncated user list. If the documented lookup cap is reached, return `truncated: true` and a warning.

### 3. `getProjectCreationMetadata`

Input:

```js
{ projectKey: "ENG" }
```

Output:

```js
{
  issueTypes: [
    { id: "10001", name: "Bug", description: "An error or defect." }
  ],
  linkTypes: [
    { id: "10000", name: "relates to", inward: "relates to", outward: "relates to" }
  ]
}
```

Return only issue types available for creation in the selected project and the link types configured on the Jira site. The frontend must present these as selections. Managers should not have to guess or manually type Jira IDs and link type names.

### 4. `getDashboardData`

Input:

```js
{
  customerProjectKeys: ["SUP"],
  engineeringProjectKeys: ["ENG", "CORE"],
  targetProjectKey: "ENG",
  lookbackDays: 90
}
```

Validation:
- Both project-key arrays must be non-empty, unique and contain valid strings.
- `targetProjectKey` must be one of `engineeringProjectKeys`.
- `lookbackDays` must be an integer from 1 through 365.
- Customer and engineering project selections must not overlap.
- The combined selection is limited to four projects per analysis, matching the adapter's explicit Forge invocation budget.
- Apply a documented per-project retrieval cap. The default demo window is 90 days.
- Reject requests whose selection cannot be analysed within the Forge invocation budget rather than silently processing an arbitrary subset.

Resolver sequence:
1. Validate the request.
2. Call `fetchDashboardIssues` on the Jira adapter.
3. Pass its normalized records into `analyzeEngineeringFlow` from the analysis engine.
4. Join cluster recommendations by `clusterId`.
5. Store a minimal analysis snapshot in KVS, bound to the current Jira site and initiating account, with an expiry timestamp.
6. Return the structured result.

Output:

```js
{
  analysisId: "opaque-analysis-id",
  generatedAt: "2026-12-20T12:00:00.000Z",
  scope: {
    customerProjectKeys: ["SUP"],
    engineeringProjectKeys: ["ENG", "CORE"],
    targetProjectKey: "ENG",
    lookbackDays: 90
  },
  coverage: {
    analysisComplete: true,
    customer: { fetchedCount: 20, truncated: false, failedProjectKeys: [] },
    engineering: { fetchedCount: 40, truncated: false, failedProjectKeys: [] },
    history: { issueCount: 25, truncated: false },
    activeWork: { issueCount: 12, truncated: false },
    warnings: []
  },
  clusters: [
    {
      id: "cluster-abc12345",
      title: "Recurring export timeout",
      customerIssueKeys: ["SUP-101", "SUP-102"],
      ticketCount: 2,
      highestPriority: "High",
      sharedTerms: ["export", "timeout"],
      clusterExplanation: "Explainable grouping evidence from the analysis engine.",
      coverageStatus: "uncovered",
      confirmedEngineeringLinks: [],
      possibleEngineeringMatches: [],
      coverageExplanation: "No matching engineering work found in the analysed data."
    }
  ],
  developerSummaries: [
    {
      accountId: "jira-account-id",
      displayName: "Developer Name",
      relatedResolvedIssueKeys: ["ENG-21"],
      historicalEvidenceByCluster: {},
      openAssignedIssueCount: 4,
      overdueAssignedIssueCount: 1,
      workloadAsOf: "2026-12-20"
    }
  ],
  recommendations: [
    {
      clusterId: "cluster-abc12345",
      chosenDeveloper: { accountId: "jira-account-id", displayName: "Developer Name" },
      relatedHistoricalIssueKeys: ["ENG-21"],
      evidenceStatus: "supported",
      workloadIndicators: {
        openAssignedIssueCount: 4,
        overdueAssignedIssueCount: 1,
        provisionalAssignmentsInThisRun: 0
      },
      explanation: "A concise explanation grounded in Jira assignment evidence."
    }
  ]
}
```

The cluster example is illustrative. Actual values must come from the analysis engine.

The analysis engine currently exports `analyzeEngineeringFlow(input, options)`. The resolver must call that exact name. Its input is:

```js
{
  customerIssues: [NormalizedIssue],
  engineeringIssues: [NormalizedIssue],
  historicalIssues: [NormalizedIssue],
  activeWorkIssues: [NormalizedIssue],
  developers: [{ accountId, displayName }],
  asOf: "YYYY-MM-DD"
}
```

Its output is:

```js
{
  clusters: [ClusterWithCoverage],
  developerSummaries: [DeveloperSummary],
  recommendations: [DeveloperRecommendation]
}
```

Current engine coverage statuses are `confirmed`, `possible`, `uncovered` and `insufficient_evidence`. The resolver may add `incomplete` when Jira retrieval is truncated or a selected project/history source failed. When analysis is incomplete, an engine `uncovered` result must be presented as `incomplete`, and its owner recommendation must be withheld. Confirmed Jira links remain confirmed recorded links. Possible matches must include a warning that candidate coverage may be incomplete.

### 5. `approveRecommendations`

Input:

```js
{
  analysisId: "opaque-analysis-id",
  targetProjectKey: "ENG",
  issueTypeId: "10001",
  linkTypeName: "relates to",
  approvedClusters: [
    {
      clusterId: "cluster-abc12345",
      assigneeAccountId: "jira-account-id",
      summary: "Investigate recurring export timeouts"
    }
  ]
}
```

Rules:
- The list must contain at least one cluster and no duplicate cluster IDs.
- Each cluster must belong to the stored analysis, have been classified `uncovered` with complete analysis coverage, and have a supported recommendation.
- The chosen owner may differ from the recommendation, but must be revalidated as assignable in the target project at approval time.
- The target project must match the project selected for the stored analysis.
- The issue type and link type must be valid in the target Jira site.
- The stored analysis must belong to the initiating account/site and must not be expired.
- No write API may run before this resolver is called with an explicit manager approval.
- Create one engineering issue per approved cluster. Do not create subtasks or arbitrary investigation/review/testing tasks.

Output:

```js
{
  created: [
    {
      clusterId: "cluster-abc12345",
      issueKey: "ENG-85",
      issueUrl: "https://example.atlassian.net/browse/ENG-85",
      assigneeAccountId: "jira-account-id",
      linkedCustomerIssueKeys: ["SUP-101", "SUP-102"],
      failedCustomerIssueLinks: []
    }
  ],
  failures: [
    {
      clusterId: "cluster-xyz",
      stage: "create",
      code: "jira_permission_denied",
      message: "The issue could not be created. Check Create Issues permission."
    }
  ]
}
```

The result must preserve partial success. If issue creation succeeds but assignment or linking fails, return the created issue key and each failed operation. Retrying must reuse the created issue and retry only unfinished operations.

## Jira adapter contract

File: `src/jira/adapter.js`

The adapter owns Jira REST access, pagination, normalization, user lookup and Jira writes. It must not perform clustering, recommend developers or construct UI view models.

Required exports:

| Function | Input | Output |
|---|---|---|
| `listProjects` | `{ query? }` | `{ projects }` |
| `listAssignableUsers` | `{ projectKey, query? }` | `{ users, truncated, warnings }` |
| `listIssueTypes` | `{ projectKey }` | `{ issueTypes }` |
| `listIssueLinkTypes` | `{}` | `{ linkTypes }` |
| `fetchDashboardIssues` | Dashboard scope | Normalized source records plus coverage |
| `createEngineeringIssue` | `{ projectKey, issueTypeId, summary, description, assigneeAccountId, idempotencyMarker }` | Created/reused issue plus assignment result |
| `assignIssue` | `{ issueKey, assigneeAccountId }` | Assignment success/failure, used for retries |
| `linkCustomerIssues` | `{ engineeringIssueKey, customerIssueKeys, linkTypeName }` | Per-customer-issue success/failure |

`fetchDashboardIssues` returns:

```js
{
  customerIssues: [NormalizedIssue],
  engineeringIssues: [NormalizedIssue],
  historicalIssues: [NormalizedIssue],
  activeWorkIssues: [NormalizedIssue],
  developers: [{ accountId, displayName }],
  coverage: {
    analysisComplete: true,
    customer: { fetchedCount: 0, truncated: false, failedProjectKeys: [] },
    engineering: { fetchedCount: 0, truncated: false, failedProjectKeys: [] },
    history: { issueCount: 0, truncated: false, warnings: [] },
    activeWork: { issueCount: 0, truncated: false, warnings: [] },
    warnings: []
  }
}
```

### Creation metadata

`listIssueTypes({ projectKey })` must retrieve issue types available for creating issues in the selected project. Use Jira's project-scoped create-metadata issue-type endpoint, rather than asking the frontend to guess an ID. Exclude subtask issue types because the product creates one independent engineering issue per problem cluster and does not decompose work into subtasks.

The resolver exposes both issue types and configured Jira link types through `getProjectCreationMetadata({ projectKey })`. The frontend uses the returned IDs/names as select options and still validates the chosen values during approval.

### Normalized issue shape consumed by the engine

```js
{
  id: "10001",
  key: "ENG-42",
  projectKey: "ENG",
  summary: "Checkout fails after payment",
  description: "Plain text extracted from Jira Atlassian Document Format.",
  priority: "High",
  issueLinks: [
    { issueKey: "SUP-17", linkType: "relates to" }
  ],
  statusCategoryKey: "indeterminate",
  resolution: null,
  assigneeAccountId: "jira-account-id",
  dueDate: "2026-12-25",
  assignedAccountIds: ["jira-account-id"],
  assignmentHistory: [
    { accountId: "jira-account-id", assignedAt: "2026-11-01T10:00:00.000Z" }
  ]
}
```

Use `null` for absent scalar values and empty arrays for absent collections. Missing assignees must not cause an issue to be discarded. Descriptions must be flattened from ADF into plain text. Never pass raw Jira responses to the analysis engine.

Adapter rules:
- Request only fields used by the product.
- Use enhanced JQL search with `nextPageToken`.
- Cap the number of customer and engineering candidates analysed per project and report when the cap is reached.
- Preserve issue links only when they point to a selected engineering project. Normalize the issue key and link type. A link does not imply the issue is resolved.
- Retrieve assignee history from changelog items whose field is `assignee`. Use the changed-to and changed-from account IDs where present. Never use the changelog author as an assignee.
- Use `POST /rest/api/3/changelog/bulkfetch` with the selected issue IDs and assignee field filter, and follow its next-page token.
- Current active work must be scoped to the selected engineering projects, remain unresolved and retain assignee and due-date fields.
- Developers passed to the engine must be assignable in `targetProjectKey`. A historical account ID by itself is not enough.
- A project 403, issue-security omission, failed page or hit retrieval cap must be reflected in coverage warnings. Do not claim an exhaustive no-match result when the source is incomplete.
- Handle Jira 400, 401, 403, 404, 429 and 5xx responses distinctly. Do not retry writes blindly.

## Analysis engine contract

File: `src/engine/index.mjs`

Required public export: `analyzeEngineeringFlow(input, options)`.

The engine receives normalized issues and developer records only. It has no Forge imports, Jira API calls or frontend dependencies.

The output fields currently provided by the engine are:

- `clusters`: stable cluster ID, representative title, customer issue keys, ticket count, priority summary, shared terms, pairwise similarity evidence and explanation.
- `coverageStatus`: `confirmed`, `possible`, `uncovered` or `insufficient_evidence`.
- `confirmedEngineeringLinks`: actual Jira link evidence only.
- `possibleEngineeringMatches`: candidate issue keys, similarity evidence and shared terms.
- `developerSummaries`: relevant historical resolved issue keys and current assigned-work counts.
- `recommendations`: one primary developer for an uncovered recurring cluster when relevant assignment evidence exists. If evidence is insufficient, return no owner.

Integration conditions for the current engine branch:
1. Only links from selected engineering projects may be passed in `issueLinks`. This prevents unrelated issue links from being classified as engineering coverage.
2. The adapter must supply real assignee transitions, not changelog authors.
3. The adapter must pass only users assignable in the selected target project as `developers`.
4. The engine's `assignmentHistory` includes `assignedAt`. The current recommendation implementation ranks by evidence count and similarity, then assigned-work indicators and allocation balancing. If the workstream chooses to use recency as an additional tie-breaker, document and test that before changing output fields.
5. Singleton clusters with `insufficient_evidence` are not eligible for automatic owner recommendations or issue creation.
6. Similarity thresholds must be evaluated against the separate ground-truth fixture labels. Those labels must never enter the engine input.

The engine output is evidence, not a claim that a common root cause has been proven.

## Frontend contract

Directory: `src/frontend/`

The frontend uses `invoke` from `@forge/bridge` with the exact resolver names above. It may import shared status constants, but not the Jira adapter or analysis engine.

It is responsible for:
- Project and lookback selection.
- Loading, empty, incomplete, permission and error states.
- Cluster lists and details.
- Separate confirmed-link and possible-match presentation.
- Developer history and assigned-work indicators.
- Editing the proposed owner and issue summary.
- A preview of the issue execution pack.
- Explicit manager approval.
- Showing created Jira issue links and partial failures.

No write call occurs on project selection, analysis, recommendation editing or preview. Only the explicit approval action calls `approveRecommendations`.

## Execution pack

The resolver creates an Atlassian Document Format description for each approved cluster. It includes:
- Problem title and short cluster summary.
- Customer issue keys and issue URLs.
- The cluster's explanation and recurring terms.
- Analysis scope and date.
- Relevant completed engineering issue keys used as assignment evidence.
- The selected owner and the recorded assigned-work indicators at analysis time.
- A concise proposed next action.

It must not include unsupported skill ratings, availability claims, similarity described as probability, or a claim that an existing issue resolved the problem.

## Write safety and idempotency

Use KVS for a minimal analysis snapshot and per-cluster approval record. Store the initiating account/site, scope, cluster IDs, customer issue keys, evidence keys, recommended owner, generated time and expiry time. Do not store full Jira descriptions when keys and generated evidence are sufficient.

Use a stable marker derived from the engine cluster ID, for example `efo-cluster-abc12345`, as a Jira label on the created issue and alongside the KVS approval record. The adapter checks the marker in the target project before creating. If one issue is found, reuse it. If multiple issues carry the marker, stop and report a duplicate-marker error instead of selecting one arbitrarily. If a create request times out, the next attempt must check the marker before another create request.

`createEngineeringIssue` creates or reuses the issue and attempts assignment, returning the created issue even when assignment fails, with an explicit nested `assignment` result. The adapter also exports `assignIssue` so the resolver can retry a failed assignment without creating another issue. The resolver stores the issue key and operation results in KVS as soon as it can.

The write path must separately report create, assignment and link results. A created issue must never be lost from the result because a later operation failed. On retry, reuse the marker issue, retry assignment only if it is still not assigned to the manager-selected user, and retry only failed customer links. The adapter must make repeated link requests safe so an approval retry cannot create duplicate issue relationships. A repeated completed approval returns the existing result.

## Integration and tests

Integration order:
1. Freeze and review this contract.
2. Integrate the Jira adapter and its normalizer tests.
3. Integrate the analysis engine and run its fixture-based evaluation.
4. Integrate the frontend and resolver invocation tests.
5. Add resolver tests for permissions, invalid requests, incomplete coverage and approval gating.
6. Run Forge lint/deploy checks, then install on a Jira test site.
7. Perform the end-to-end acceptance checklist including create, assign, link and duplicate retry.
8. Generate the judge installation link, verify setup instructions and record the under-five-minute demo.

Minimum contract tests:
- Every resolver rejects missing or malformed payloads.
- The engine receives normalized values and never raw Jira envelopes.
- Confirmed links are sourced only from actual Jira links in selected engineering projects.
- Possible matches never become confirmed links.
- Incomplete retrieval never produces an uncovered recommendation.
- Only uncovered recurring clusters with supported evidence can be approved.
- The chosen owner is revalidated as assignable at approval time.
- Analysis and preview perform no Jira writes.
- One approved cluster creates at most one engineering issue.
- Partial link failures preserve the created issue and retry only missing links.

## Current project status and remaining blockers

The following application components are integrated into `main`:
- Shared resolver contract and dashboard/approval request validators, including non-overlapping project roles and the four-project run cap.
- Deterministic analysis engine, synthetic Jira fixtures and separate ground-truth labels.
- Jira Cloud adapter with bounded enhanced-JQL retrieval, bulk assignee changelogs, explicit incomplete-coverage reporting, project-scoped issue-type metadata, marker-based issue reuse, separate assignment outcomes and duplicate-safe customer-link retries.
- Resolver handlers for project options, assignable users, creation metadata, dashboard analysis and manager-approved issue creation.
- Manager-facing UI Kit flow for project selection, problem evidence, allocation review, creation preview and partial-write results.
- Engine, fixture-integrity, shared-contract, Jira-adapter and resolver tests, plus the frontend JSX build check.

The latest integrated Node 26 application workflow on `main` passed **73 tests with 73 passing and 0 failing**. The same run passed the frontend JSX build check. This is code-level validation; it is not proof of a Forge installation or a live Jira workflow.

The remaining blockers are external deployment and submission requirements:
- No registered Forge application ID, `manifest.yml`, `package.json` or lockfile is present on `main`.
- A developer with access to the Atlassian Developer account must install the Forge CLI, authenticate with `forge login`, and register this app once using `forge register engineering-flow-orchestrator`. Registration assigns the app ID and writes it to the manifest. Do not register it again after an app ID exists, because a second registration creates a different app identity.
- After registration, add the deployable Forge manifest and package dependencies, run Forge lint/deploy, and install the app on a Jira test site.
- Complete live acceptance for project permissions, incomplete retrieval, issue creation, assignment, link failures, duplicate retry and cross-user/site isolation.
- Generate the production installation link, verify the judge setup and sample-data procedure, and record the required public demo video.

The current execution environment has no Atlassian CLI login or Developer Console access, so it cannot register or deploy the app.

## Official references

- Codegeist 2026 rules: https://codegeist2026.devpost.com/rules
- Jira global page: https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-global-page/
- Forge UI Kit resources: https://developer.atlassian.com/platform/forge/manifest-reference/resources/
- Forge Node.js runtime: https://developer.atlassian.com/platform/forge/function-reference/nodejs-runtime/
- Forge invocation limits: https://developer.atlassian.com/platform/forge/limits-invocation/
- Forge resolver: https://developer.atlassian.com/platform/forge/runtime-reference/forge-resolver/
- Forge Key-Value Store: https://developer.atlassian.com/platform/forge/storage-reference/kvs/
- Jira enhanced JQL search: https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/
- Jira bulk changelog fetch: https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/
- Jira issue creation and assignment: https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/
- Jira issue links: https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-links/
