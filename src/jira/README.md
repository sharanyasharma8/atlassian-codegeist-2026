# Jira adapter

This directory contains the Jira Cloud REST API adapter for Engineering Flow Orchestrator.

## Exports

`adapter.js` exports the shared Jira adapter functions:

- `checkEngineeringIssueVisibility({ issueKey })` (read-only, current-user issue-visibility check; requests only the issue key)
- `listProjects({ query? })`
- `listAssignableUsers({ projectKey, query? })` (bounded to Jira's first 1,000 directory users and returns a warning about the API limit)
- `listIssueTypes({ projectKey })` (project-scoped createable issue types, excluding subtasks)
- `listIssueLinkTypes({})`
- `fetchDashboardIssues(scope)`
- `reconcileEngineeringIssue({ projectKey, idempotencyMarker })` (read-only marker lookup)
- `createEngineeringIssue(input)` (create or reuse only; it does not assign)
- `assignIssue({ issueKey, assigneeAccountId })` (separate assignment stage and retry)
- `linkCustomerIssues(input)`

`adapter-core.mjs` contains the request and normalization logic. It accepts an injected `requestJira` function so the adapter can be tested without a Jira site or Forge runtime.

`checkEngineeringIssueVisibility` performs a current-user `GET /rest/api/3/issue/{issueKey}?fields=key` through the existing `api.asUser().requestJira()` binding. A validated HTTP 200 whose returned key exactly matches the requested key returns only `{ visible: true }`. HTTP 403 and 404 return only `{ visible: false, status: 403 | 404 }`. Network errors, 5xx responses, unexpected statuses and malformed or mismatched success bodies throw a sanitized `JiraVisibilityCheckError`; Jira error text and issue details are never returned. This method does not create, update, assign or link issues.

## Data retrieval limits

- Customer and engineering issue searches use Jira enhanced JQL at `/rest/api/3/search/jql` with `nextPageToken`.
- Jira search fields are selected per source. Customer, engineering-candidate and historical searches retain descriptions for text analysis. Active-work searches request only `assignee`, `status`, `resolution` and `duedate`; workload counts do not use descriptions or issue-link data.
- Customer issue search is limited to issues created within the selected lookback period. Engineering candidate search includes all unresolved issues regardless of creation date, plus issues resolved within the selected lookback period. Each project and data source is capped at 100 issues per analysis.
- One analysis accepts up to four selected projects in total.
- Historical assignment data covers resolved engineering issues from the last 365 days.
- Bulk assignment history is limited to three pages per request batch.
- Current assigned-work data includes unresolved, non-Done issues with an assignee.
- Jira's assignable-user endpoint examines only the first 1,000 directory users and does not provide a total. A shorter response does not prove that every assignable user was returned. The adapter exposes this limitation in warnings and supports the endpoint's `query` filter. A response of 1,000 users is marked truncated.
- Up to 25 customer issues are linked in one adapter call. Any remaining links are returned as explicit failures.

Customer, engineering and historical issue results must include the requested `fields.issuelinks` array, and each returned link must contain a verifiable inward/outward endpoint. Active-work results deliberately omit issue-link data because workload calculation does not use it. Missing or malformed required link data marks that project's source as failed rather than treating it as no recorded relationship.

Search pages are deduplicated by Jira issue key before normalized records reach the analysis engine. Identical repeated records are retained once. If records with the same key disagree on material analysis fields (including identity, text, labels, components, link endpoints/type, status, resolution, assignee or due date), the ambiguous issue is excluded, the relevant project is marked failed, and a warning makes analysis coverage incomplete. The engine therefore receives unique issue keys and the resolver withholds uncovered classifications and recommendations whenever this source is incomplete. Authentication, permission, transport, pagination and malformed-response failures are also surfaced as source failures; a failed search is never represented as a successful empty result.

Bulk changelog `created` values returned as Unix epoch seconds are normalized to UTC ISO timestamps (ISO date strings are also accepted). Malformed changelog records, invalid assignee-change timestamps, incomplete changelog pagination, and invalid assignable-user responses mark history coverage incomplete.

Any search cap, failed project request, incomplete changelog retrieval or truncated active-work result marks `coverage.analysisComplete` false. The analysis must not present an uncovered result or owner recommendation as complete when this flag is false.

Search results include only issues visible to the current Jira user. Issue-level security can hide records that the adapter cannot detect.

## Writes and retries

`reconcileEngineeringIssue` is read-only and never creates an issue. It returns `status: "found"` with one visible marker match, or `status: "inconclusive"` when no match is visible, the search fails, a result is malformed, or multiple matches require manual reconciliation. An empty JQL result is not proof that a previous create failed because Jira search visibility can lag behind the create request.

`createEngineeringIssue` checks the marker before creating. Exactly one match is reused; multiple matches stop before a new create request and raise the stable `jira_duplicate_marker` code for manual reconciliation. The create request is not blindly retried. A network failure, HTTP 408 or 5xx response, unreadable or invalid successful response, or missing issue key is marked with `error.outcomeUnknown = true` and `error.reconciliationRequired = false`; the unknown outcome alone moves the resolver to `needs_reconciliation`. The separate `reconciliationRequired = true` flag is reserved for explicit manual reconciliation, such as duplicate marker matches. The resolver persists `needs_reconciliation`; a later retry performs only the read-only marker lookup and must not issue another create while the result remains inconclusive. A definitive Jira rejection (for example, a received 400/401/403) remains a failed creation rather than an unknown outcome. Marker lookup and issue creation are separate Jira requests, so this is not an atomic exactly-once guarantee.

Creation and assignment are separate. The resolver persists the returned issue key before calling `assignIssue`; a failed assignment can therefore be retried without creating another issue. `linkCustomerIssues` first reads the engineering issue's existing links and skips only an exact match for the requested relationship: engineering issue outward, customer issue inward, with the selected link type. A reverse directional relationship is not treated as already linked and does not suppress the requested relationship write. A preflight response may contain the linked counterpart alone or both endpoints; both endpoints are compared when present. A link preflight failure, including missing or malformed `fields.issuelinks` data or a permission error, fails closed and performs no writes.

See [the bounded Jira API performance audit](../../docs/JIRA_API_PERFORMANCE_AUDIT.md) for request-count estimates and the Forge invocation-budget assessment.

The resolver must call write functions only from the explicit manager approval flow. The adapter does not expose writes to the frontend directly.

## Permissions and configuration

The Forge manifest, package configuration and registered app ID are owned by Account 1 and are intentionally not changed here.

Expected Jira classic scopes:

- `read:jira-work` for project and issue search, issue links and assignment changelogs.
- `read:jira-user` for assignable-user lookup.
- `write:jira-work` for issue creation, assignment and issue linking.

The app uses `api.asUser().requestJira()`. Jira permissions still apply to the installing user's actions. The user needs Browse Projects for selected projects, Create Issues and Assign Issues in the target project, Link Issues for the engineering project, and visibility of each linked issue. Issue linking must be enabled on the Jira site.

The Forge app must include the existing `@forge/api` dependency and use the Node runtime chosen by Account 1. No dependency or runtime change is made by this workstream.

## Tests

Run the adapter tests with Node's built-in test runner:

```sh
node --test src/jira/adapter-core.test.mjs
```

The adapter entry point can be syntax-checked with the repository's ESM package configuration after Account 1 adds the Forge scaffold.

Issue types are loaded from the selected project's create metadata. Link retries check existing engineering-issue links before posting a new relationship.
