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

Draft PR #34 at `9f61602b613515690944205d5fd533ebf602071d` contains the candidate Forge scaffold, root manifest, package configuration and lockfile while preserving the registered App ID. The `efo-approval` entity includes `originatingAccountId: string`, and Account 5's manifest/schema review is PASS. These files are not yet integrated into the combined candidate. Authenticated Forge validation, deployment, permission grant and live Jira behavior have not been verified. The implementation details above describe reviewed source branches, not an independently installed production app.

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

PR #34 carries a draft manifest with a Jira global page, resolver, Node.js 26 runtime, retention trigger, entity indexes, the `originatingAccountId` attribute and the existing registered App ID. Account 5's source-level schema review is PASS, but the manifest is not yet integrated or authenticated against Forge. No live installation or production behavior is claimed.

## Public source repository

[https://github.com/sharanyasharma8/atlassian-codegeist-2026](https://github.com/sharanyasharma8/atlassian-codegeist-2026)

## Demo video

A public YouTube video has not been recorded or published. The demo storyboard is in [docs/DEMO_STORYBOARD.md](DEMO_STORYBOARD.md). The eventual video must show the actual app running in Jira, be publicly visible on YouTube and be shorter than five minutes.

## Installation link

A verified production Forge installation link has not been issued. The app owner must deploy the original app and enable sharing for external judges before the link can be added to the Devpost submission.

## Submission state

This is a description draft, not a release approval. Account 5's branch-level reviews are PASS for backend resolver/security logic at `d5d529c7e231ae370d8d61675a953f3f9722a747`, adapter visibility and cross-layer 403 redaction at `bc42fed71d628bdef9f5f7a191576f63b9219352`, frontend redacted-result presentation at `596f95f0e8dcab1f005152127724096b97d09bad`, and Forge manifest/schema at `9f61602b613515690944205d5fd533ebf602071d`. The adapter is rebased onto the frozen backend, and the platform schema includes `originatingAccountId`. These are independent branch checks, not an integrated candidate result.

Strict integrated-release validation on the exact combined candidate, Account 5's final review of that candidate, authenticated Forge CLI lint, deployment, real Custom Entity Store persistence/index activation, scheduled retention, independent Jira installation and live acceptance remain outstanding. The historical FAIL verdict on candidate `407aab5` applies only to that older candidate.

The submission is not ready until Account 5 assembles the reviewed component heads into one candidate; strict `workflow_dispatch` validation passes on that exact SHA with manifest validation and all eight application/frontend suites; Account 5 reviews the combined candidate; authenticated Forge lint and deployment succeed; live Forge/Jira acceptance passes; external sharing and a verified installation link are available; and the public demonstration video is recorded and published.
