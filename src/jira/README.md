# Jira adapter

This directory contains the Jira Cloud REST API adapter for Engineering Flow Orchestrator.

## Exports

`adapter.js` exports the shared Jira adapter functions:

- `listProjects({ query? })`
- `listAssignableUsers({ projectKey, query? })` (returns an explicit truncation flag and warning at 100 users)
- `listIssueTypes({ projectKey })` (project-scoped createable issue types, excluding subtasks)
- `listIssueLinkTypes({})`
- `fetchDashboardIssues(scope)`
- `createEngineeringIssue(input)`
- `linkCustomerIssues(input)`

It also exports `assignIssue({ issueKey, assigneeAccountId })`. The shared contract lists assignment as a separate write stage but does not list a separate adapter export. The resolver can use this function to retry assignment without creating another issue.

`adapter-core.mjs` contains the request and normalization logic. It accepts an injected `requestJira` function so the adapter can be tested without a Jira site or Forge runtime.

## Data retrieval limits

- Customer and engineering issue searches use Jira enhanced JQL at `/rest/api/3/search/jql` with `nextPageToken`.
- Each project and data source is capped at 100 issues per analysis.
- One analysis accepts up to four selected projects in total.
- Historical assignment data covers resolved engineering issues from the last 365 days.
- Bulk assignment history is limited to three pages per request batch.
- Current assigned-work data includes unresolved, non-Done issues with an assignee.
- The assignable-user lookup is limited to 100 users per query and returns `truncated: true` with a warning when it reaches that cap. Refine the query to narrow the list.
- Up to 25 customer issues are linked in one adapter call. Any remaining links are returned as explicit failures.

Any search cap, failed project request, incomplete changelog retrieval or truncated active-work result marks `coverage.analysisComplete` false. The analysis must not present an uncovered result or owner recommendation as complete when this flag is false.

Search results include only issues visible to the current Jira user. Issue-level security can hide records that the adapter cannot detect.

## Writes and retries

`createEngineeringIssue` checks for an existing issue carrying the cluster idempotency label before creating a new issue. The label is included on creation so a retry can find and reuse the issue. It then attempts assignment and returns the created issue even when assignment fails. The assignment result is included separately.

Use `assignIssue` to retry a failed assignment. `linkCustomerIssues` first reads the engineering issue's existing links and skips relationships already present, making a repeated request safe after partial failure. A link preflight failure fails closed and performs no writes.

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

The application module workflow syntax-checks the Forge adapter entry point as an ES module on Node 26. Forge lint and live Jira-site checks still require the registered Forge scaffold.

Issue types are loaded from the selected project's create metadata. Link retries check existing engineering-issue links before posting a new relationship.
