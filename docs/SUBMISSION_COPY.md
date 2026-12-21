# Devpost submission draft

This document contains the proposed project description and the release facts available in the repository on December 21, 2026. It is a submission draft, not a claim that the app is ready for judging.

## Project name

Engineering Flow Orchestrator

## Tagline

Turn recurring customer issues into explainable engineering work.

## Category

Apps for Software Teams.

## Short description

Engineering Flow Orchestrator is a Jira app concept that groups recurring customer reports, distinguishes recorded engineering relationships from possible matches, and helps managers assign uncovered problem clusters using visible evidence.

## Problem

Customer-facing issues often arrive as separate reports, while engineering teams manage bugs and tasks in different Jira projects. Similar complaints can remain fragmented. Existing engineering relationships can be difficult to inspect, and uncovered problems can wait for an owner.

Managers also need context before distributing work. Historical assignment records can show previous involvement, while current assigned-work counts provide a limited view of existing commitments. Neither should be treated as proof of expertise or availability.

## Solution

Engineering Flow Orchestrator brings these steps into a manager-facing Jira workflow.

It retrieves issues from a customer-facing Jira project and an engineering Jira project, groups similar customer reports and displays an explanation for each cluster. It distinguishes actual Jira issue links from possible text matches. A no-match result is scoped to the selected engineering project and analysis period.

For uncovered clusters, the application reviews relevant historical assignee changes and current assigned-work indicators. It recommends a primary developer based on the recorded evidence and project assignability. The manager can change the recommended owner.

Before any Jira write, the manager reviews the issue summary, issue type, target project, link type, supporting customer issues and execution pack. The MVP approves one cluster per request. A separate approval request is required for each additional cluster.

## Technical implementation

The application source uses Atlassian Forge UI Kit components, the Forge bridge and a Forge resolver. The frontend invokes resolver functions for project options, project-scoped creation metadata, dashboard analysis and manager-approved operations.

The resolver uses the current Jira user's context for Jira REST calls through `api.asUser().requestJira()`. The adapter reads projects and issues, searches with enhanced JQL pagination, retrieves assignee changelog history, checks assignable users, reads issue types and link types, creates engineering issues, assigns owners and links customer issues.

The analysis engine normalizes issue text, builds TF-IDF vectors and uses cosine similarity and clustering logic to group customer reports and identify possible engineering matches. Recorded Jira issue links remain separate from text similarity. Developer recommendations use historical assignee transitions and raw unresolved/overdue assignment counts.

The approval path stores an analysis snapshot scoped to the Jira user and site, validates the approved cluster against that snapshot, and uses a per-site, target-project and cluster reservation. The approval record uses the Custom Entity Store entity name `efo-approval`. Creation state is persisted separately from assignment and link outcomes. A created issue key is saved before assignment and linking continue. Retries resume incomplete stages. Unknown create outcomes and duplicate marker matches require reconciliation rather than a blind second create.

PR #34 merged to `main` at `c2ca230100d20c3764d8c9af7702e07b717b85c5` from exact source head `8c44ef2393f782d7ff38a704a6a437939435bea7`. Account 5 recorded an exact-head PASS in comment [6442439627](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/34#issuecomment-6442439627). Both exact-head Forge platform runs [50817848598](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50817848598) and [50817858950](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50817858950) passed 140/140 and structural manifest validation; authenticated Forge CLI lint was skipped. No deployment, index activation or live Jira acceptance is claimed.

## What makes it useful

The workflow brings problem clustering, engineering coverage and assignment evidence into one place. It keeps the manager in control of the final owner and approval decision, and it makes partial or uncertain write outcomes visible rather than presenting every operation as successful.

## Limitations

- Similarity is not proof of a shared root cause.
- A recorded Jira link does not prove resolution.
- Previous assignment is evidence of involvement, not expertise.
- Assigned-work counts do not establish capacity or availability.
- No-match results apply only to the selected projects, visible issues and analysis period.
- Restricted issues and incomplete Jira retrieval can affect the available evidence.
- The MVP approves one cluster per invocation.
- Reservation and marker recovery reduce duplicate risk but cannot guarantee exactly-once Jira writes.
- The app's Forge manifest, deployment, external installation and live Jira acceptance have not been verified.

## Atlassian technology requirement

The reviewed source is structured as a Forge Jira app. It uses a Jira global-page frontend pattern with Forge UI Kit, Forge resolver functions, the Forge bridge, the Forge Jira API in the current user's context, and Forge KVS/Custom Entity Store code for analysis snapshots and approval reservations.

PR #34's merged source head was `8c44ef2393f782d7ff38a704a6a437939435bea7`; its merge commit is `c2ca230100d20c3764d8c9af7702e07b717b85c5`.

## Public source repository

[https://github.com/sharanyasharma8/atlassian-codegeist-2026](https://github.com/sharanyasharma8/atlassian-codegeist-2026)

## Demo video

A public YouTube video has not been recorded or published. The demo storyboard is in [docs/DEMO_STORYBOARD.md](DEMO_STORYBOARD.md). The eventual video must show the actual app running in Jira, be publicly visible on YouTube and be shorter than five minutes.

## Installation link

A verified production Forge installation link has not been issued. The app owner must deploy the original app and enable sharing for external judges before the link can be added to the Devpost submission.

## Submission state

This is a description draft, not a release approval.

### Current component branches

- **Backend PR #21:** merged into main at `2e88302f9914f92aebc6a78c8e63c08e34c96f29`; the resolver runtime reviewed by Account 5 remains `d5d529c7e231ae370d8d61675a953f3f9722a747`.
- **Adapter PR #28:** merged to main at `1010aa95d7beadd2e29c0cc17c52dfc21bdeb7c7` from exact head `265e53e97afd612f7c3d3b96099cb5658dddb5e0`; its exact-head and post-merge Application workflows all passed 139/139. Account 5 recorded a source-review PASS for this exact head.
- **Frontend PR #23:** frozen at `596f95f0e8dcab1f005152127724096b97d09bad`, with Account 5 privacy PASS.
- **Forge platform PR #34:** merged at `c2ca230100d20c3764d8c9af7702e07b717b85c5` from exact head `8c44ef2393f782d7ff38a704a6a437939435bea7`; two exact-head runs passed 140/140 and Account 5's exact-head PASS is recorded in comment 6442439627. Authenticated Forge CLI lint was skipped.
- **PR #32 documentation/workflow:** rebuilt as exact head `a836ed0c348e1c8c6a110a10fe1fdba9b3e3d316`, direct child of main `c2ca230100d20c3764d8c9af7702e07b717b85c5`, one commit ahead / zero behind and exactly 13 paths. Normal Application run [50828276016](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50828276016) passed 139/139 across the five suites present before PR #23; JSX/ESLint remain to be run once the frontend branch is integrated.

### Disposable candidate verdicts

Account 5's final integrated source/security review is **PASS** for disposable PR #44 candidate `151fe39cf6aba01414ee8dcd4dcddbfbf5c78124` only. Its pinned inputs were backend runtime d5, adapter production bc42, platform 9f616, frontend 596f95 and docs snapshot `d98b1c270fcadd4d27387737dd90a3c0058524b5`. Strict candidate PR-event application run [50801872777](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50801872777) passed 175/175 plus 1/1 manifest regression; separate platform run [50801872767](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50801872767) passed 139/139. This was not a manual PR #32 workflow dispatch.

### PR #49 candidate: source-review PASS on this exact SHA

PR #49 disposable candidate `8505ef63c8849644f3176f8aabba78e9054fada6` has successful application workflow [50808355862](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808355862) and Forge platform workflow [50808356127](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808356127). Account 5 recorded **PASS — independent source review** on that exact candidate ([comment 6441613733](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/49#issuecomment-6441613733)). This is candidate-specific source/integration approval only, not final main-branch, deployment or release authorization. The application workflow was a normal PR-event run, not PR #32's manual strict workflow; authenticated Forge CLI lint was skipped.

Earlier refreshed candidates PR #46 (`a381dfab10aac6ee8f0826c21c296dac9586b6cd`) and PR #47 (`07e04a6846f873c15614fa83619ec2c40b8eebc3`) each recorded one test-fixture failure: the test submitted `Blocks` while its resolver metadata stub listed only `Relates`. These are older candidate results, superseded as the latest automation evidence by PR #49's successful workflows and candidate-specific source-review PASS. Preserve Account 5's historical FAIL on candidate `407aab5e85d92404c98f6201872aa07f8748e541` as applying only to that older candidate.

The manual `workflow_dispatch` of PR #32's strict workflow, authenticated Forge CLI lint, non-production deployment, hosted Custom Entity Store persistence/index activation, scheduled retention, live Jira permission and write acceptance, external sharing, judge installation link and public demo remain outstanding. PR #32 also needs clean integration and fresh CI after this documentation correction. No approval for the 90-day detailed-record retention policy is recorded. This description does not claim production installation, live Jira acceptance, retention-policy approval or judge readiness.
