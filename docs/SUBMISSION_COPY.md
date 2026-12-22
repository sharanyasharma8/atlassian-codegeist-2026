# Devpost submission copy

## Project name
Engineering Flow Orchestrator

## Tagline
Turn recurring customer issues into explainable, manager-approved engineering work.

## Category
Apps for Software Teams.

## Short description
Engineering Flow Orchestrator is a Jira app for engineering managers. It groups recurring customer reports, distinguishes recorded engineering relationships from possible text matches, and helps managers review ownership evidence before approving engineering work.

## The problem
Customer-facing issues often arrive as separate reports while engineering teams track bugs and tasks in different Jira projects. Similar reports are difficult to assess together. Managers may not know whether engineering work already exists, which reports point to the same problem, or who has relevant previous assignment experience.

## The solution
Engineering Flow Orchestrator connects customer issue patterns with engineering work in a manager-facing Jira workflow.

The manager selects a customer project, a separate engineering project, and an analysis period. EFO retrieves the Jira issues visible to that user, groups similar customer reports, and explains the evidence behind each cluster.

It keeps three evidence states distinct:

- **Confirmed relationship:** Jira contains an actual issue link. A link does not prove the problem is resolved.
- **Possible match:** text similarity suggests an engineering issue for review. This is not a recorded relationship.
- **No matching work found:** no qualifying candidate was found in the selected engineering project and period. This does not claim related work is absent elsewhere.

For uncovered clusters, EFO uses relevant historical assignee changes and current unresolved/overdue assigned-work indicators to recommend an assignable developer. These are evidence of prior involvement and recorded work, not proof of expertise or capacity. The manager can change the proposed owner.

Before any Jira write, the manager reviews the target project, issue type, link type, summary, selected owner, supporting customer issues and execution-pack preview. The MVP approves one cluster per request. Issue creation, assignment and linking are tracked separately so partial outcomes are not presented as complete.

## Built with Atlassian Forge
EFO is a Jira global-page application built on Atlassian Forge:

- Forge UI Kit (@forge/react) renders the Jira experience.
- Forge Bridge (@forge/bridge) connects the frontend to resolver functions.
- Forge Resolver (@forge/resolver) exposes the backend workflow.
- Forge API (@forge/api) performs Jira REST requests in the current user's context.
- Jira REST APIs provide project, issue, changelog, user, assignment and issue-link data.
- Forge KVS and Custom Entity Store persist scoped analysis snapshots and approval reservations.
- A scheduled Forge function implements compaction of completed approval records.

The code also validates Jira request paths against an explicit EFO endpoint allowlist before using Forge's trusted-route API.

## Approval and recovery design
Analysis does not create or modify Jira issues. An explicit manager approval is required. The approval reservation is scoped by Jira site, target project and cluster. The created issue key is saved before assignment and customer linking continue. Recovery resumes the saved operation and checks existing links before adding missing ones. Ambiguous create outcomes require reconciliation rather than a blind second create.

## Limitations
- Text similarity is not proof of a shared root cause.
- A recorded Jira link does not prove resolution.
- Historical assignment is evidence of involvement, not expertise.
- Assigned-work counts do not establish capacity or availability.
- Results are limited to issues visible to the current Jira user in the selected projects and analysis period.
- Issue-level security and incomplete Jira retrieval can limit available evidence.
- The MVP approves one cluster per invocation.
- Live hosted storage, multi-manager recovery and scheduled retention acceptance are separate from automated test results.

## Source code
https://github.com/sharanyasharma8/atlassian-codegeist-2026

## Installation
Use the production Forge installation link generated in the Atlassian Developer Console. The app owner reports that production deployment, external sharing and an independent-account installation-link test are complete. Paste the exact generated installation URL into the Devpost installation field; do not substitute a development URL or app ID.

## Privacy
https://github.com/sharanyasharma8/atlassian-codegeist-2026/blob/main/docs/PRIVACY_POLICY.md

## Terms
https://github.com/sharanyasharma8/atlassian-codegeist-2026/blob/main/docs/TERMS_OF_SERVICE.md

## Demo video
Add the public YouTube URL after recording. The video must show the app running in Jira, be publicly accessible and remain under five minutes.

## Submission status
This document is prepared copy, not proof of a submitted Devpost entry. Complete every required Devpost field, add the production installation URL and public YouTube URL, submit the entry, and verify that Devpost shows it as submitted.
