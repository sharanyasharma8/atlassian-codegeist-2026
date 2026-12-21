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

PRs #21, #28, #34, #32 and #23 are now merged. Current main is `0ff10f8e40983577faaabc104d51749fdb573457`. PR #23 merged from exact frontend head `a66aa5aca3c44b3502326bb37f415339f60e79d7` after Account 5's exact-head independent source/security PASS ([review](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/23#pullrequestreview-6443841173)). The strict PR-head run passed 176/176, and a normal post-merge main Application run passed 176/176; neither is live deployment or hosted Jira acceptance.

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

The integrated source is structured as a Forge Jira app. It uses a Jira global-page frontend pattern with Forge UI Kit, Forge resolver functions, the Forge bridge, the Forge Jira API in the current user's context, and Forge KVS/Custom Entity Store code for analysis snapshots and approval reservations. Source integration and automated tests do not establish a deployed app or live tenant behavior.

PR #34's merged source head was `8c44ef2393f782d7ff38a704a6a437939435bea7`; its merge commit is `c2ca230100d20c3764d8c9af7702e07b717b85c5`.

## Public source repository

[https://github.com/sharanyasharma8/atlassian-codegeist-2026](https://github.com/sharanyasharma8/atlassian-codegeist-2026)

## Demo video

A public YouTube video has not been recorded or published. The demo storyboard is in [docs/DEMO_STORYBOARD.md](DEMO_STORYBOARD.md). The eventual video must show the actual app running in Jira, be publicly visible on YouTube and be shorter than five minutes.

## Installation link

A verified production Forge installation link has not been issued. The app owner must deploy the original app and enable sharing for external judges before the link can be added to the Devpost submission.

## Submission state

**Draft only — not ready to submit.** The integrated source is on `main` at `0ff10f8e40983577faaabc104d51749fdb573457`, with PRs #21, #28, #34, #32 and #23 merged. PR #23 source head `a66aa5aca3c44b3502326bb37f415339f60e79d7` has Account 5's exact-head independent source/security **PASS** ([review](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/23#pullrequestreview-6443841173)).

### Current automated evidence

- Application PR run [50830609951](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830609951): 176/176 on `a66aa5aca3c44b3502326bb37f415339f60e79d7`.
- Strict manual `workflow_dispatch` integrated-release run [50831283165](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50831283165): 176/176 on `a66aa5aca3c44b3502326bb37f415339f60e79d7`, zero failures/skips. Required-file preflight, structural manifest validation, JSX build, ESLint/no-undef, syntax checks and all eight suites passed.
- Forge platform run [50830610054](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830610054): 140/140 on `a66aa5aca3c44b3502326bb37f415339f60e79d7`; structural manifest validation passed. Authenticated Forge CLI lint was skipped.
- Post-merge main Application run [50841256170](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50841256170): 176/176 on `0ff10f8e40983577faaabc104d51749fdb573457` in a normal push-triggered Application run.

The strict PR-head result is not a strict final-main result. The final-main strict workflow must be run after this documentation PR merges. Do not describe automated fixture/unit/adapter results as live Jira acceptance.

### Release gates not completed

Authenticated Forge CLI lint; final-main strict dispatch; authorized non-production deployment; both Custom Entity Store indexes observed ACTIVE; hosted storage and transaction verification; live two-manager Jira acceptance; scheduled retention execution; explicit 90-day retention-policy approval; independent judge installation link; public YouTube demo shorter than five minutes; and completed Devpost submission remain outstanding. Manual Jira app-launch verification is also pending.

The current text description is a draft. Do not submit it as evidence of a working hosted app until the installation link, live workflow and public demo are independently verified.

