# Judge setup

## Release status

**Current status: FAIL / NOT READY.**

Branch-level security and privacy reviews have advanced, but the application stack is not integrated and no judge installation is available.

- **Backend PR #21** is frozen at `d5d529c7e231ae370d8d61675a953f3f9722a747`. Exact-head CI passed **115/115 application** and **9/9 contract tests** ([50792512683](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792512683), [50792512665](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792512665)). Account 5's independent resolver/security review is **PASS**, not final release sign-off. The no-key cross-manager reservation path now uses immutable `originatingAccountId`; existing issue details are returned only after a strict current-user visibility check.
- **Adapter PR #28** is at `bc42fed71d628bdef9f5f7a191576f63b9219352`. Exact-head CI passed **138/138 application** and **9/9 contract tests** ([50796737682](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796737682), [50796737571](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796737571)). Account 5 marked the visibility API and duplicate-page, active-work field and asymmetric `Blocks` regressions **PASS**. The real adapter-to-resolver visibility-denial regression is present and passed on the rebased adapter head, and PR #28 has not been rebased onto the final backend head.
- **Frontend PR #23** at `596f95f0e8dcab1f005152127724096b97d09bad` passed **111/111 application** and **9/9 contract tests** ([50796368064](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368064), [50796368253](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368253)). JSX bundling, ESLint and all three frontend suites passed. Account 4 confirmed the no-key redaction contract and Account 5's frontend privacy review is **PASS**. PR #23 remains draft.
- **Platform PR #34** at `9f61602b613515690944205d5fd533ebf602071d` passed structural validation and **115 application tests** in [run 50796467950](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796467950). Locked `npm ci` passed. Authenticated Forge CLI lint was skipped because the required secrets were unavailable. Its manifest and structural validator now declare `originatingAccountId: string`` on `efo-approval` and remains based on an older backend head.
- **PR #32** remains the preferred documentation and common-workflow path. Documentation revision `d98b1c270fcadd4d27387737dd90a3c0058524b5` passed **74/74** in [run 50798713578](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50798713578). The JSX bundle passed. The integrated-release preflight was skipped on this pull-request event; the frontend lint configuration and three frontend helper/test pairs were absent, so lint and frontend suites did not run. The executed suites were contracts, engine, fixtures, resolver and adapter. Later PR #32 commits only update documentation.

The historical Account 5 **FAIL** verdict on candidate `407aab5e85d92404c98f6201872aa07f8748e541` remains valid for that exact older candidate only. Its 150/150 run does not represent the current branch heads. The current disposable integration candidate is assembled on audit/account5-integrated-release-20261221..

PR #34's branch contains the root Forge manifest and package files, but they are not integrated into main. The manifest declares the required `originatingAccountId: string` entity attribute. No authenticated Forge lint, deployment, index activation, app installation, live Jira acceptance, public demo video or verified judge installation link is complete.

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

1. Review the restored Forge project files on draft PR #34. Preserve the registered app ID, runtime, modules, permissions and committed package lockfile. Do not create or register a replacement app.
2. Rebase and integrate the current backend, adapter and frontend stack before treating the PR #34 scaffold as the release source.
3. Confirm the root `manifest.yml` has the Jira global page and resolver wiring, the supported Node.js runtime, the required Jira scopes, and the `efo-approval` Custom Entity Store. Add the missing `originatingAccountId: string` attribute before integration. Keep the existing `recordType`, `operationHash`, retention index and `storage:app` scope.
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

These are the expected scopes from the current source imports and API operations. PR #34's draft manifest declares these scopes, but the PR is not integrated and no deployed app permission screen has been verified. Confirm the final scopes against the integrated manifest and the installation permission screen.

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

The project remains **FAIL / NOT READY**.

The latest branch-level reviews report the backend resolver/security logic as PASS, the adapter visibility API and all three adapter P2 regression areas as PASS, and the frontend redaction presentation as PASS. These reviews apply to separate branch heads. The real adapter-to-resolver visibility-denial regression is present and passed on the rebased adapter head, PR #28 is still based on an old backend commit, and PR #34 must be rebased and add `originatingAccountId` to its manifest.

PR #32 documentation revision `d98b1c270fcadd4d27387737dd90a3c0058524b5` passed 74/74 in [run 50798713578](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50798713578), but did not execute integrated-release mode. Its JSX bundle passed; its strict preflight was skipped on the pull-request event; frontend ESLint and all three frontend suites were absent and did not run. Later PR #32 edits are documentation-only. A valid combined candidate containing the latest backend, rebased adapter, frontend and corrected manifest does not yet exist. The historical 150/150 **FAIL** verdict applies only to old candidate `407aab5`.

The next validation must be a manual `workflow_dispatch` of Application module tests with `validation_mode=integrated-release` against the exact combined candidate. Record its SHA, workflow run, test count and skipped-step list. A normal PR run or separate branch totals are not substitutes.

Authenticated Forge CLI lint, deployment, external sharing, installation link, independent Jira installation, live reads/writes, issue-security replay, Custom Entity Store retention and recovery acceptance remain unverified. Do not publish the app as ready for judges until those gates are closed and Account 5 reviews the exact final integrated candidate.



## References

- [Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules)
- [Forge app distribution and installation links](https://developer.atlassian.com/platform/forge/distribute-your-apps/)
- [Promote an existing Forge app to staging or production](https://developer.atlassian.com/platform/forge/staging-and-production-apps/)
- [Forge CLI install command](https://developer.atlassian.com/platform/forge/cli-reference/install/)
- [Forge scopes](https://developer.atlassian.com/platform/forge/manifest-reference/scopes-forge/)
- [Jira product scopes](https://developer.atlassian.com/platform/forge/manifest-reference/scopes-product-jira/)
- [Jira global page module](https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-global-page/)
