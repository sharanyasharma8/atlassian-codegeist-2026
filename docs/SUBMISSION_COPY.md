# Devpost submission copy

## Project name

Engineering Flow Orchestrator

## Tagline

Turn recurring customer issues into explainable engineering work.

## Category

Software Teams.

## Short description

Engineering Flow Orchestrator analyzes customer-facing Jira issues, groups recurring problems, checks their relationship to engineering work and recommends an owner for uncovered problem clusters.

## Problem

Customer-facing issues often arrive as separate reports, while engineering teams manage bugs and tasks in different Jira projects. Similar complaints can remain fragmented, existing engineering relationships can be difficult to inspect and uncovered problems can wait for an owner.

Managers also need context before distributing work. Historical assignment records can show previous involvement, while current assigned-work counts provide a limited view of existing commitments. Neither should be treated as proof of expertise or availability.

## Solution

Engineering Flow Orchestrator brings these steps into a manager-facing Jira application.

It retrieves issues from selected customer and engineering projects, groups similar customer reports and displays an explanation for each cluster.

For each cluster, it distinguishes actual Jira relationships from possible text matches. When no candidate is found in the analyzed data, it states that scope explicitly.

For uncovered clusters, the application reviews relevant historical assignment records and current assigned-work indicators. It recommends one primary developer for each independent problem cluster. A manager can edit the recommendation before approving the work.

After approval, the application creates one engineering issue per approved cluster, assigns the selected developer, links the supporting customer issues and adds a structured execution pack.

## Technical implementation

The application is built for Atlassian Forge and uses Jira Cloud issue data.

The analysis approach uses text normalization, TF-IDF and cosine similarity to identify recurring customer reports and possible engineering matches. Actual Jira issue links are kept separate from similarity suggestions.

Historical assignment evidence is derived from Jira assignment changes. Current assigned-work information is calculated from unresolved issues in the selected engineering project.

The workflow requires explicit manager confirmation before creating or linking Jira issues.

[Before submission, confirm the final Forge modules, APIs, scopes, tests and implementation details against the completed application.]

## What makes it useful

The application connects customer problem patterns with existing engineering work and allocation decisions.

It helps a manager see what has a recorded engineering relationship, what only has a possible match and what has no matching engineering work in the analyzed data.

The application keeps evidence visible and leaves ownership decisions with the manager.

## Limitations

- Similarity is not proof of a shared root cause.
- A recorded Jira link does not prove resolution.
- Previous assignment is evidence of involvement, not expertise.
- Assigned-work counts do not establish capacity or availability.
- No-match results apply only to the selected projects and analysis period.

## Atlassian technology requirement

[Before submission, describe the actual Forge modules and Jira APIs used by the final build. Include the production installation link and the steps required for judges to install and test the app.]

## Demo video

[INSERT PUBLIC YOUTUBE URL]

## Source repository

[INSERT PUBLIC REPOSITORY URL]

## Installation link

[INSERT PRODUCTION FORGE INSTALLATION LINK]
