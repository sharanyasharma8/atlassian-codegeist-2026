# Judge setup

## Application and access
Engineering Flow Orchestrator (EFO) is a Jira global-page app built on Atlassian Forge.

The app owner reports that the production deployment, external sharing configuration, production installation and independent-account installation-link test have been completed. Judges should use the production installation link provided in the Devpost entry. The development Jira site and development URL are not substitutes for the judge link.

The app owner should test the exact link from the Devpost entry before submission. Installation requires a Jira site administrator. The Jira user running the application must have permission to browse the selected customer and engineering projects.

## Jira permissions
The app operates in the current Jira user's permission context. The user running analysis needs:
- Browse Projects and issue visibility in both selected projects.
- Access to the relevant issue fields and changelog information.

To test manager-approved writes, the user also needs:
- Create Issues in the engineering project.
- Assign Issues in the engineering project.
- Link Issues on the Jira site and in the relevant project context.

The app does not bypass project permissions or issue-level security.

## Prepare a judge test site
Use a non-production Jira Cloud site and synthetic data only. Create or select two different Jira projects: one customer-facing project and one engineering project. Do not select the same project for both.

The repository contains synthetic Jira-shaped input records in the fixtures directory, including recurring export timeout reports, inventory synchronization reports, delayed login-code reports, payment retry reports, billing webhook reports, engineering candidates, assignment changelogs and active-work indicators.

**The fixture JSON files are not imported into Jira automatically.** The current app has no fixture-import or Jira-seeding action. To reproduce the fixture scenarios, create equivalent issues in Jira manually.

A compact useful dataset should include:
1. Two or more customer reports about the same recurring problem.
2. One engineering issue with an actual Jira issue link to a customer issue, for a confirmed-relationship example.
3. A separate engineering issue with similar wording but no Jira link, for a possible-match example.
4. A separate customer cluster with no qualifying engineering candidate, for a no-match example.
5. A few unresolved engineering issues assigned to test users, with realistic due dates, if workload indicators are to be shown.
6. Assignee changes made through Jira if historical assignment evidence is to be demonstrated. EFO reads Jira changelog history; fixture changelog records are not automatically loaded.

Do not create fake Jira user account IDs from the fixture files. Assign issues to real, authorised test users who are assignable in the engineering project.

## Run the analysis
1. Install EFO using the production link.
2. Open Engineering Flow Orchestrator from Jira's Apps navigation.
3. Select the customer-facing project and a different engineering project.
4. Choose an analysis period that includes the synthetic test issues.
5. Run analysis.
6. Review the overview and coverage warnings. Results include only issues and users visible to the current Jira user.
7. Open each cluster and inspect its customer issue keys, representative summary and explanation.
8. Review confirmed Jira relationships separately from possible text matches. Similarity is a candidate signal, not proof of shared root cause.
9. Review uncovered clusters and any available developer assignment evidence.

## Review and approve engineering work
No Jira write occurs during analysis or recommendation. The manager must review the proposed target project, issue type, summary, owner, link type, supporting customer issue keys and execution-pack preview.

The MVP processes one approved cluster per request. Each additional cluster requires a separate approval request.

After approval, verify the returned engineering issue directly in Jira. Check the summary, selected assignee, supporting customer issue links and execution pack. A successful API response alone is not sufficient acceptance evidence.

For a first judge walkthrough, use a dedicated synthetic cluster and do not approve a write unless the manager has reviewed the proposed changes and has the required Jira permissions.

## Recovery and limitations
The implementation includes reservation, idempotency and partial-write recovery logic. Automated tests exercise controlled storage and Jira request harnesses; these are not substitutes for a live fault-injection acceptance test on the judge's Jira site.

If issue creation, assignment or linking fails, inspect the state reported by EFO and the issue in Jira before retrying. Do not create a second approval or manually create a replacement issue while an earlier create outcome is uncertain. An ambiguous create outcome requires reconciliation.

## Privacy and retention
EFO's privacy policy is available at:
https://github.com/sharanyasharma8/atlassian-codegeist-2026/blob/main/docs/PRIVACY_POLICY.md

Terms of Service:
https://github.com/sharanyasharma8/atlassian-codegeist-2026/blob/main/docs/TERMS_OF_SERVICE.md

Analysis snapshots are designed to expire after 30 minutes. Detailed completed approval records are designed to be retained for 90 days before compaction into minimal deduplication tombstones. Site owners should review and approve whether this retention period is appropriate. The daily hosted retention process and all hosted storage transaction scenarios should not be inferred from unit tests alone.

## Source and further documentation
- Source repository: https://github.com/sharanyasharma8/atlassian-codegeist-2026
- Architecture: [ARCHITECTURE.md](ARCHITECTURE.md)
- Acceptance plan: [ACCEPTANCE_TESTS.md](ACCEPTANCE_TESTS.md)
- Synthetic data guide: [../fixtures/README.md](../fixtures/README.md)
- Demo storyboard: [DEMO_STORYBOARD.md](DEMO_STORYBOARD.md)
