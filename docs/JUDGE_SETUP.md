# Judge setup

## Release status

**Account 5's final verdict on temporary integrated candidate `407aab5e85d92404c98f6201872aa07f8748e541` is FAIL. Release is not approved for judging.**

Its combined workflow [run 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876) passed **150/150 tests, 0 failed, 0 skipped**. This was a temporary integration snapshot, closed unmerged. It predates the latest resolver visibility/retention work, adapter corrections and frontend hardening. The passing result does not overrule the security, adapter or platform findings.

The accepted main baseline is separate: commit `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5` passed 74/74 tests in [run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752). Current branch results are independent: PR #21 e473f909 passed 109/109 plus 9/9, PR #28 d5bcc289 passed 118/118 plus 9/9, and PR #23 b420d590 passed 110/110 plus 9/9. Do not add these counts together.

The completed-replay resolver change is now present on PR #21 head `e473f9093499dc9fbf11b01abafcbe17e32b090b`. It performs current-user visibility preflight and redacts saved details on denied or inconclusive reads. However, PR #28's current Jira adapter still does not export `checkEngineeringIssueVisibility({ issueKey })`. Real adapter-to-resolver security is therefore not yet verified, and Account 5's re-review of the backend head is pending.

The latest PR #21 head also implements the proposed 90-day detailed-record retention and durable schema-version-3 tombstone. Its regression proves a compacted tombstone prevents a second create. Project/data-owner approval, Account 5 re-review and live Custom Entity Store/scheduled-trigger validation remain outstanding.

The latest PR #28 head contains code and tests for duplicate page-key handling, active-work fields without descriptions, and reverse directional-link retry. It remains based on an older PR #21 head and is not mergeable until rebased. Account 5 re-review is still required.

PR #34 is draft at head `3e1b5aad4fd786bed34330de29ac5af07e417358`, based on old PR #21 head `ba022a557e3a947a53a2f13a774e2c7eaab0e404`, not current `e473f909...`. Its successful [platform workflow run 50786240549](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50786240549) passed structural manifest validation and 105/105 application tests. Authenticated Forge CLI lint and enforcement were skipped because `FORGE_EMAIL` and `FORGE_API_TOKEN` were not configured. This is not authenticated Forge lint.

PR #23 latest head `b420d590279d9f5d9e8b23a63b02530491577fac` passed 110/110 application tests and 9/9 contract tests, including JSX, ESLint and all three frontend regression suites. Its redacted-result UI is presentation support only; the backend still needs the real adapter method.

No authenticated Forge lint, deployment, external sharing, verified production installation link, independent Jira installation, live Jira reads/writes/security/recovery acceptance or public demo video has been verified. The original registered Forge scaffold and its real manifest/package files still need integration.

This guide describes remaining requirements. It is not evidence that the app is installed, deployed or ready for judges.

## What a judge needs

The judge environment requires:

- A Jira Cloud site where the installer has site-administrator rights.
- Access to the production Forge installation link issued by the app owner.
- At least one customer-facing Jira project and one engineering Jira project.
- Test issues, changelog history and assigned-work data prepared in those projects.
- A Jira user who can browse the selected issues and, for the approval test, create issues, assign issues and link issues in the target engineering project.

The repository fixtures are examples for preparing the Jira site. They are not imported automatically, and the application does not currently provide a fixture-import action.

## Forge deployment and sharing

These steps must be completed by the app owner using the original registered Forge app:

1. Recover the original generated Forge project. Preserve its actual app ID, modules, package versions and lockfile.
2. Integrate the current frontend, resolver, Jira adapter and storage changes into that project.
3. Confirm the root `manifest.yml` uses the intended Jira global page and resolver wiring, the supported Node.js runtime, the Jira permission scopes required by the code, and the `efo-approval` Custom Entity Store with its `storage:app` scope.
4. Run Forge manifest validation and lint with the Forge CLI. Deploy the verified build to the production environment.
5. In the Atlassian Developer Console, open the registered app and select **Distribution**.
6. Under **Distribution controls**, select **Edit**. Choose **Sharing** for an installation by judges outside the app owner's organisation. Choose **Sharing within organization** only when every installing administrator belongs to an organisation of the app owner.
7. Select Jira as the Atlassian product for installation, save the distribution settings, and copy the installation link generated by the Developer Console.
8. Test the link from an account that is not an app contributor and install it on a separate Jira Cloud test site before publishing it.

Atlassian requires an app to be deployed to production before its installation link can be shared. A site administrator must use the link to select a site, review the requested permissions and confirm installation. See [Atlassian's Forge distribution guide](https://developer.atlassian.com/platform/forge/distribute-your-apps/) for the current process.

The project documentation must only be updated with the actual link after the app owner confirms that the production deployment and external sharing steps succeeded and the link has been tested.

## Required scopes and Jira permissions

The source code currently uses these permission categories:

| Permission | Purpose |
|---|---|
| `read:jira-work` | Read Jira projects, issues, changelogs and issue relationships |
| `read:jira-user` | Read user profile and account information needed for assignable-user selection |
| `write:jira-work` | Create engineering issues, assign issues and create customer issue links |
| `storage:app` | Access Forge app storage used by approval reservations |

These are the expected scopes from the current source imports and API operations. The generated production manifest is not in this repository, so the final scope declaration must be checked against the recovered manifest and deployed app permission screen before installation.

The installer must be a Jira site administrator to install the shared app. The person running analysis must have **Browse Projects** permission in each selected project and must be able to see the relevant issues under issue-level security. The person approving an engineering issue must also have:

- **Create Issues** in the target engineering project.
- **Assign Issues** in the target engineering project.
- **Link Issues** for the requested customer-to-engineering relationship.
- Jira issue linking enabled on the site.

The app calls Jira REST APIs in the current user's permission context. It does not bypass project permissions or issue-level security.

## Prepare the Jira test site

Create or select one customer-facing project and one engineering project. They must be different projects. The current manager UI selects one customer project and one engineering project for an analysis. The analysis period is selected from the available lookback options.

Prepare real Jira records that cover the following scenarios:

1. **Confirmed relationship.** Add recurring customer reports and link the related engineering issue using a real Jira issue link. The link should be visible from the engineering issue.
2. **Possible text match.** Add a customer cluster and an engineering issue with similar language, but do not create a Jira issue link between them.
3. **No matching work.** Add a recurring customer cluster for which the selected engineering project contains no qualifying candidate during the selected analysis period.
4. **Historical assignment evidence.** Use resolved engineering issues with actual assignee changelog transitions. The application derives previous assignment from the changed assignee field, not from the changelog author.
5. **Current assigned work.** Have unresolved and overdue issues assigned to developers in the selected engineering project. Add due dates where an overdue example is required.
6. **Assignable owner.** Ensure the user selected for a recommendation is assignable in the target engineering project.
7. **Control issues.** Add unrelated or singleton issues to confirm that generic shared wording does not force them into a recurring cluster.

The sample scenarios in [fixtures/README.md](../fixtures/README.md) can guide this preparation. Do not copy the expected clusters from `fixtures/ground-truth.json` into application results. The ground-truth file is an evaluation reference only.

## Install the app

Once the app owner has published and independently tested the production link:

1. Sign in to the Atlassian account that administers the Jira test site.
2. Open the installation link supplied by the app owner.
3. Select the Jira site on which the app should be installed.
4. Review the permissions shown on the Atlassian installation screen.
5. Confirm installation.
6. Open Jira and select **Apps** from the main navigation. Open **Engineering Flow Orchestrator** from the app list.

A judge installation link is not available yet. Do not use an app ID, development URL or guessed link as a substitute.

## Run the manager workflow

1. Open Engineering Flow Orchestrator from Jira's **Apps** navigation.
2. Select the customer-facing Jira project and the engineering Jira project. Select different projects.
3. Choose the analysis lookback period and run the analysis.
4. Review the overview and coverage warnings. Results include only issues and users visible to the current Jira user.
5. Open a problem cluster and inspect its customer issue keys, representative summary and explanation.
6. Inspect confirmed Jira links separately from possible text matches. A possible match is not a recorded Jira relationship. A no-match result only applies to the selected project and analysis period.
7. Open the team evidence for an uncovered cluster. Review historical assignment issue keys and timestamps, plus the unresolved and overdue assigned-work counts.
8. Treat those counts as recorded work indicators, not a measure of developer capacity or availability.
9. Review the recommended owner. Change the owner when appropriate.
10. Select one uncovered cluster for approval. Choose the issue type and link type available in the target engineering project, review the summary and execution-pack preview, and confirm the operation.
11. The MVP accepts one approved cluster per invocation. Submit another cluster in a separate approval request.

## Verify the created engineering issue

After approval, open the issue key returned by the application in Jira and verify:

- The issue exists in the selected engineering project.
- The summary matches the manager-approved summary.
- The selected owner is assigned.
- The requested customer issue links are present.
- The description contains the execution pack, including the recurring customer problem, supporting issue keys, analysis scope, cluster evidence, shared terms, original recommended developer, historical assignment evidence supporting that original recommendation, manager-selected final owner, and recorded unresolved/overdue work counts at analysis time.

A successful API response is not enough for live acceptance. Inspect the created issue and its links in the Jira user interface.

## Verify failure recovery

Use a dedicated test issue and a controlled failure scenario. Do not inject failures into production data.

- For an issue that was created but whose assignment or one or more customer links failed, retry the saved operation and confirm that completed work is not repeated and another issue is not created.
- For an ambiguous create outcome or duplicate idempotency marker, confirm that the app requires reconciliation and does not offer an ordinary create retry.
- For a known, definitive create failure, confirm that retry is available only when the persisted creation status is failed and both `outcomeUnknown` and `reconciliationRequired` are explicitly false.

The resolver and adapter unit tests cover controlled versions of these cases. The real Forge storage transaction behavior and Jira search visibility must still be confirmed on the installed test site.

## Acceptance status

The current release status is **FAIL / not approved**. Account 5's final FAIL verdict applies to temporary candidate `407aab5`; no replacement verdict has been issued for the newer PR #21, #28 and #23 heads.

The resolver-side visibility preflight and 90-day retention/tombstone are now implemented and unit-tested on PR #21 head `e473f909...`. The real adapter method is still absent from PR #28, so actual current-user Jira visibility and fail-closed replay are not verified end-to-end. Account 5 has been asked to re-review the new resolver head.

PR #34's latest successful structural workflow skipped authenticated Forge CLI lint and enforcement because the required credentials were not configured. PR #34 is also based on an older PR #21 head and needs rebase. No Forge deployment, independent Jira installation, live reads/writes, issue-security replay or recovery test has been verified.

The latest PR #28 branch has passed its targeted adapter regressions and its independent 118/118 + 9/9 workflows, but it needs rebase onto PR #21's current head and Account 5 re-review. The latest PR #23 branch passed 110/110 + 9/9 including JSX and frontend ESLint. Neither branch result is an integrated main acceptance.

Do not use this setup guide as proof of judge readiness. Publish an installation link only after production deployment, external sharing and successful installation on an independent Jira site have been confirmed. Do not claim a public demo video or completed Devpost submission until the actual video is public and Devpost confirms submission.

## References

- [Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules)
- [Forge app distribution and installation links](https://developer.atlassian.com/platform/forge/distribute-your-apps/)
- [Promote an existing Forge app to staging or production](https://developer.atlassian.com/platform/forge/staging-and-production-apps/)
- [Forge CLI install command](https://developer.atlassian.com/platform/forge/cli-reference/install/)
- [Forge scopes](https://developer.atlassian.com/platform/forge/manifest-reference/scopes-forge/)
- [Jira product scopes](https://developer.atlassian.com/platform/forge/manifest-reference/scopes-product-jira/)
- [Jira global page module](https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-global-page/)
