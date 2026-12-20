# Judge setup instructions

## Status before submission

The final installation link and exact in-app navigation labels must be inserted after production deployment.

Do not submit this document with unresolved placeholders.

## What the app needs

Engineering Flow Orchestrator is intended to run inside Jira Cloud.

The judge needs an Atlassian site and a site administrator account to install the Forge app.

The user running the analysis needs access to:

- The selected customer-facing project.
- The selected engineering project.
- The issues returned by the selected analysis periods.

The user approving new engineering work also needs permission to create and assign issues in the engineering project and link issues across both projects.

Issue linking must be enabled in Jira.

## Installation

1. Open the installation link: [INSERT PRODUCTION FORGE INSTALLATION LINK].
2. Sign in to the Atlassian site where the app should be installed.
3. Select the Jira product and site shown on the installation screen.
4. Review the permissions requested by the app.
5. Install the app as a site administrator.
6. Open Jira.
7. Open Engineering Flow Orchestrator from Jira global navigation.

The production app must be deployed and sharing enabled in Atlassian Developer Console before the installation link is generated.

## Project access

Select one or more customer-facing Jira projects and one or more engineering projects. Select one of the engineering projects as the target for new work.

For the selected user, verify:

- Browse Projects access in every selected customer and engineering project.
- Assignable-user access for the selected target engineering project.
- Issue-level security permits access to the records being analyzed.
- Create Issues permission in the engineering project.
- Assign Issues permission in the engineering project.
- Link Issues permission on the relevant project.
- The Jira site has issue linking enabled.

The application must respect the current user's Jira permissions. It must not use elevated access to expose issues the user cannot view.

## Reproducible data

The repository contains synthetic Jira-shaped source records under `fixtures/`. The pure analysis engine and its fixture-backed tests are in `src/engine/`.

The ground-truth labels are separate from the source records. They are used for evaluation and must not be loaded as application results.

[BEFORE SUBMISSION: confirm the implemented sample-data or seeded-site procedure. The repository fixtures are not automatically installed into Jira.]

Preferred judge path:

1. Open the app.
2. Select the clearly labelled sample dataset or the prepared demo projects.
3. Run the analysis.
4. Inspect one confirmed link, one possible match and one no-match cluster.
5. Inspect developer assignment evidence and assigned-work indicators.
6. Change the suggested owner for one uncovered cluster.
7. Review the issue preview.
8. Approve the write.
9. Open the created engineering issue and inspect its execution pack and customer issue links.

The sample-data path must run the same normalization, clustering, matching and recommendation functions as the live Jira path. It must not return precomputed dashboard results. The current pure engine tests exercise the same exported analysis functions with the synthetic issue fixtures.

If the app does not provide a sample-data mode, use a prepared Jira site containing records seeded from the synthetic fixtures. Do not ask judges to create dozens of issues manually.

## Permissions and privacy

The app analyzes only issues accessible to the current user in the selected projects and analysis windows.

The data shown in a recommendation is evidence of recorded Jira history. It is not a statement about a person's expertise, availability or capacity.

Synthetic fixtures contain no real customer or employee information.

## Known limitations

[BEFORE SUBMISSION: replace this section with limitations verified against the final build.]

Expected limitations include:

- Text similarity can return false positives and false negatives.
- A Jira link proves a recorded relationship, not resolution.
- Assignment history proves previous assignment, not expertise.
- Assigned-work counts do not establish capacity.
- No-match results apply only to the selected projects and analysis period.

## Troubleshooting

### The app does not appear in Jira global navigation

Confirm that the app installed successfully, the Jira product was selected during Forge distribution setup and the app is available in the site's global navigation.

### Analysis is marked incomplete

Check the coverage warnings for failed projects, retrieval caps, permission errors or incomplete changelog history. Incomplete analysis must not be interpreted as proof that no matching engineering work exists.

### No issues are returned

Check the project key, analysis period, Browse Projects permission and issue-level security.

### No developers are suggested

Check whether historical assignment data is available and whether the candidate users are assignable in the engineering project.

### Issue creation fails

Check Create Issues and Assign Issues permissions, required project fields and the selected issue type.

### Issue linking fails

Check that issue linking is enabled and that the user has Link Issues permission on the relevant project.

## Submission details to fill in

- Production installation link: [INSERT LINK]
- Public source repository: [INSERT REPOSITORY URL]
- Demo video: [INSERT PUBLIC YOUTUBE URL]
- Sample data or prepared-site instructions: [INSERT VERIFIED STEPS]
- Known limitations: [INSERT FINAL VERIFIED LIST]

## Official references

- [Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules)
- [Forge app distribution](https://developer.atlassian.com/platform/forge/distribute-your-apps/)
- [Jira enhanced JQL search](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/)
- [Jira issue links](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-links/)
- [Jira issue and changelog APIs](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/)
- [Forge invocation limits](https://developer.atlassian.com/platform/forge/limits-invocation/)

The Codegeist rules require a publicly visible YouTube video shorter than five minutes, a judge installation link, detailed setup instructions, a project description and an explanation of the required Atlassian technology integration. The app must install in a judge test environment and behave consistently with the submitted video and description.
