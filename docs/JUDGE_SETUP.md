# Judge setup

## Release status

**Current status: BLOCKED / NOT READY.** PR #34 has merged at `c2ca230100d20c3764d8c9af7702e07b717b85c5` after Account 5's exact-head PASS. PR #32 is now rebuilt at `a836ed0c348e1c8c6a110a10fe1fdba9b3e3d316` with 13 paths and exact-head normal CI [50828276016](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50828276016) passing 139/139. Frontend JSX/ESLint steps await PR #23 integration; strict integrated-release validation, authenticated Forge CLI lint, live deployment/Jira acceptance and explicit 90-day retention-policy approval remain outstanding.

### Latest branch-level evidence

- **Backend PR #21:** current head `d58919327770bd7eda354067f1eb55c7add1f207`; JSDoc-only type correction `27d9994116b61c76cd16a9e8b0f86e0aafa0eb36` and docs-only hosted storage procedure follow. Resolver runtime/security review remains anchored to `d5d529c7e231ae370d8d61675a953f3f9722a747`. Current-head CI: [50804246902](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50804246902), 115/115 app; [50804246821](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50804246821), 9/9 contracts.
- **Adapter PR #28:** merged to main at `1010aa95d7beadd2e29c0cc17c52dfc21bdeb7c7` from exact source head `265e53e97afd612f7c3d3b96099cb5658dddb5e0`; exact-head Application runs [50808404879](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808404879), [50808540798](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808540798), and post-merge run [50817745386](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50817745386) each passed 139/139. Account 5 recorded a source-review PASS on this exact head.
- **Frontend PR #23:** frozen head `596f95f0e8dcab1f005152127724096b97d09bad`; Account 5 privacy PASS and branch checks 111/111 app, 9/9 contracts.
- **Forge platform PR #34:** merged to main at `c2ca230100d20c3764d8c9af7702e07b717b85c5` from exact head `8c44ef2393f782d7ff38a704a6a437939435bea7`; Account 5 exact-head PASS in [comment 6442439627](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/34#issuecomment-6442439627). Exact-head Forge runs [50817848598](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50817848598) and [50817858950](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50817858950) each passed 140/140 and structural manifest validation. Authenticated Forge CLI lint was skipped; no deployment or live Jira acceptance is claimed.
- **PR #32:** exact head `a836ed0c348e1c8c6a110a10fe1fdba9b3e3d316`, direct parent `c2ca230100d20c3764d8c9af7702e07b717b85c5`, exactly 13 files. Normal Application run [50828276016](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50828276016) passed 139/139 across the five suites available pre-PR23. JSX/ESLint are skipped until PR #23 is integrated; strict mode requires them.

### Integrated candidates

- **Newer PR #49 candidate:** disposable draft branch `qa/account3-combined-6436939`, exact head `8505ef63c8849644f3176f8aabba78e9054fada6`. Application workflow [50808355862](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808355862) and Forge platform workflow [50808356127](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808356127) both completed successfully. Account 5 recorded **PASS — independent source review** on this exact SHA ([comment 6441613733](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/49#issuecomment-6441613733)). This PASS is limited to the candidate's source/integration review, not final main, deployment or release approval. The checks were automated PR-event workflows, not PR #32's manual strict dispatch; authenticated Forge CLI lint was skipped.

- **PR #44 PASS:** pinned inputs were backend runtime `d5d529c...`, adapter production `bc42fed...`, platform `9f61602...`, frontend `596f95f...`, and docs `d98b1c...`. Candidate strict PR-event run [50801872777](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50801872777) passed 175/175 plus 1/1 manifest regression. Separate platform run [50801872767](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50801872767) passed 139/139. Account 5's final review comment [7912215634](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/44#issuecomment-7912215634) is **PASS** on this exact candidate only. It was a `pull_request` strict override, not a manual dispatch.
- **PR #46/#47 older refreshed candidates:** #46 `a381dfab10aac6ee8f0826c21c296dac9586b6cd` and #47 `07e04a6846f873c15614fa83619ec2c40b8eebc3` each recorded one test-fixture failure involving `Blocks` versus stubbed `Relates` in `src/resolvers/core.test.mjs:2513`. These are earlier candidate results; PR #49 is the newer automated-check snapshot. The earlier failures do not create an Account 5 verdict for PR #49.
- **Historical PR #36 FAIL:** `407aab5e85d92404c98f6201872aa07f8748e541` passed 150/150 in [50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876), but Account 5's verdict for that older candidate was FAIL. Preserve it only for that SHA.

PR #32's normal Application run [50828276016](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50828276016) passed 139/139 across the five suites present before PR #23 integration. The manual strict `workflow_dispatch` with `validation_mode=integrated-release` remains outstanding until PR #23 is merged last.

## Local runtime and validation setup

The Forge manifest declares the Node.js 26 runtime (`nodejs26.x`). Use Node.js **26.x** for local validation and CI parity. These commands must be run from the root of a complete integrated application checkout containing `manifest.yml`, `package.json`, `package-lock.json`, application source and the validation scripts. Before the clean rebase, PR #32 was a documentation/workflow branch without the platform manifest/package files. Its rebuilt branch is based on integrated main and therefore carries those platform files.

```bash
node --version
npm --version
npm ci --no-audit --no-fund
npm run validate:manifest
npm test
```

`npm ci` uses the committed lockfile. `npm run validate:manifest` performs the repository's structural checks for the registered app, modules, runtime, scopes, storage entity/indexes and deployment workflow. `npm test` runs the test files listed by the integrated package script. These commands are local checks; the PR #32 manual strict integrated-release workflow separately requires the full frontend suite, JSX build, ESLint/no-undef and complete required-file preflight.

### Forge CLI authentication

Use an Atlassian account authorized to access the existing registered Forge app. Authenticate interactively, then run the CLI lint command:

```bash
npx --yes @forge/cli@16.2.0 login
npx --yes @forge/cli@16.2.0 lint --non-interactive --verbose
```

The CI workflows use protected GitHub Actions secrets named `FORGE_EMAIL` and `FORGE_API_TOKEN` with `FORGE_NON_INTERACTIVE=on`. Store credentials only in the protected secret store; never commit them, place them in fixture files or expose them in a screen recording. A structural manifest validation pass is not authenticated Forge CLI lint. PR #49's platform workflow skipped authenticated lint because the protected credentials were unavailable.

### Authorized non-production deployment

Only the app owner should install the integrated app on a non-production Jira Cloud test site. After the platform and backend work is integrated on `main`, use the repository's **Deploy Forge app to development** workflow (`.github/workflows/forge-dev-deploy.yml`) with `workflow_dispatch`:

1. Enter the explicitly authorized non-production Jira Cloud hostname, such as `example.atlassian.net`.
2. Choose `install` for a first installation or `upgrade` for an existing development installation.
3. Set `confirm_authorized_nonprod` to `true` only after confirming the target is a non-production test site and approving the declared Jira scopes.
4. Confirm the protected Forge credentials are configured before starting the workflow.

The workflow is restricted to `main`. It runs locked dependency installation, structural manifest validation and authenticated Forge CLI lint; deploys only to the `development` environment; waits for both `efo-approval` indexes (`leaseExpiresAt` and `by-schema-status-completed-at`) to become `ACTIVE`; then installs or upgrades the app on the supplied Jira site. It does not target staging or production. Its automation does not verify that the Jira page can be opened; a person must launch the app manually and complete live acceptance.

Do not deploy or install from PR #32 or a disposable candidate branch. Do not use a production/customer Jira site for test data or fault injection.

## What a judge needs

The judge environment requires:

- A Jira Cloud site where the installer has site-administrator rights.
- Access to the production Forge installation link issued by the app owner.
- At least one customer-facing Jira project and one engineering Jira project.
- Test issues, changelog history and assigned-work data prepared in those projects.
- A Jira user who can browse the selected issues and, for the approval test, create issues, assign issues and link issues in the target engineering project.

The repository JSON files under `fixtures/` are synthetic analysis/evaluation inputs, not a pre-seeded Jira dataset. They are not imported or synchronized into a Jira site automatically, and the application does not provide a fixture-import or Jira-seeding action. Prepare real Jira issues and changelog records manually in the non-production test site using the scenarios below. `fixtures/ground-truth.json` is an evaluation reference only; never copy its expected classifications into application results.

## Forge deployment and sharing

These steps must be completed by the app owner using the original registered Forge app:

1. PR #34 is integrated in main at `c2ca230100d20c3764d8c9af7702e07b717b85c5`; Account 5's exact-head PASS covers source head `8c44ef2393f782d7ff38a704a6a437939435bea7`. Structural platform CI passed 140/140 twice. Authenticated Forge CLI lint was skipped and live platform acceptance remains pending.
2. Merge PR #32 after its clean exact-head normal CI. Then Account 4 must rebase PR #23 last and preserve the frontend regression suites, JSX build and ESLint/no-undef.
3. Confirm the root `manifest.yml` preserves the registered App ID, Jira global page and resolver wiring, supported Node.js runtime, required Jira scopes and `efo-approval` Custom Entity Store. The reviewed platform head now declares `originatingAccountId: string`, `leaseExpiresAt` and the composite retention index. Keep these fields, both indexes, the daily retention trigger, function export and 900-second timeout when integrating.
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

These are the expected scopes from the current source imports and API operations. The integrated PR #34 manifest declares these scopes

The installer must be a Jira site administrator to install the shared app. The person running analysis must have **Browse Projects** permission in each selected project and must be able to see the relevant issues under issue-level security. The person approving an engineering issue must also have:

- **Create Issues** in the target engineering project.
- **Assign Issues** in the target engineering project.
- **Link Issues** for the requested customer-to-engineering relationship.
- Jira issue linking enabled on the site.

The app calls Jira REST APIs in the current user's permission context. It does not bypass project permissions or issue-level security.

## Prepare the non-production Jira test site

Create or select one customer-facing Jira project and a different engineering project. Use synthetic issue content and test-only user accounts. The manager UI selects one customer project and one engineering project per analysis. Prepare the records directly in Jira; repository JSON fixtures do not populate these projects.

Prepare these cases manually:

1. **Confirmed linked issues.** Create recurring customer-facing issues and a related engineering issue. Use Jira's issue-link action to create an actual link between the records with a link type available on that site. Confirm the link is visible in Jira and can be read by the manager account. This is the confirmed-relationship case.
2. **Possible text match without a link.** Create a separate customer issue cluster and an engineering issue with similar wording, but deliberately do not link them in Jira. This must remain a text candidate rather than a confirmed relationship.
3. **No matching engineering work.** Create a recurring customer cluster with no qualifying candidate in the selected engineering project and lookback period.
4. **Historical assignment evidence.** Create or identify resolved engineering issues, then make real assignee-field changes in Jira so the issue changelog contains previous and new assignee account IDs with timestamps. Use more than one engineering issue if you want a visible history sample. The app reads the changed assignee field; the changelog author is not a substitute.
5. **Unresolved and overdue work.** Create engineering issues that remain unresolved and assign them to the developers being evaluated. Set a due date in the past for at least one unresolved issue to create an overdue example. Keep other unresolved assigned issues without past due dates so the two counts can be distinguished.
6. **Assignable users.** Ensure the proposed owners are active Jira users and are assignable in the selected engineering project. Verify the manager can see the users and has the required Assign Issues permission. A user appearing in historical changelog data does not prove that the user is currently assignable.
7. **Control issues.** Add unrelated or singleton issues to confirm that generic shared wording does not force them into a recurring cluster. Include a near-match false positive as a control.
8. **Partial-write recovery.** Reserve one dedicated uncovered cluster and approval for this case. Use an owner-approved, deterministic one-time failure mechanism in the non-production environment to fail assignment or one customer-link step only after the engineering issue has been created and its key saved. Retry the same saved approval and unchanged intent. Verify that the result retains the exact same engineering issue key, completed links are not duplicated, only unfinished stages resume, and only one issue-create request was sent. Do not create a second approval or a replacement issue for this case. If no approved live fault-injection method is available, mark live recovery as untested and use harness results only as software evidence.

The scenarios in [fixtures/README.md](../fixtures/README.md) can guide the content of these manually prepared Jira records. The JSON fixtures are inputs to the analysis/evaluation code; they are not an import file for Jira. Do not load `fixtures/ground-truth.json` into the analysis path or copy its expected clusters into the live application output.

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

Use a dedicated approval and a controlled failure on the non-production site. The initial Jira create must succeed and the created engineering issue key must be persisted before a follow-up operation fails.

- For a known partial result, capture the saved issue key (for example, `ENG-99` in the controlled adapter test). Retry the **same saved approval record with the same intent**. Confirm the returned issue key is identical, no second Jira issue is created, already-completed assignment/link work is not repeated, and only unfinished stages resume. The request trace must show one issue-create request total.
- For an ambiguous create outcome or duplicate idempotency marker, confirm that the app requires reconciliation and does not offer an ordinary create retry. An empty Jira search after an ambiguous response is not proof that the original create failed.
- For a definitive create failure, confirm that retry is available only when persisted creation status is `failed` and both `outcomeUnknown` and `reconciliationRequired` are explicitly `false`.

The resolver and adapter unit tests cover controlled versions of these cases. Unit tests do not establish live Jira recovery. Record the live case as **not verified** until the same-key recovery has passed against the installed non-production app.

## Acceptance status

**BLOCKED / NOT READY.** Account 5's previous source/security **PASS** on PR #44 applies only to candidate `151fe39cf6aba01414ee8dcd4dcddbfbf5c78124` and its pinned inputs. The newer PR #49 candidate has its own separate source-review PASS, recorded below.

The newer disposable PR #49 candidate is at exact head `8505ef63c8849644f3176f8aabba78e9054fada6`. Its Application module tests workflow [50808355862](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808355862) and Forge platform validation workflow [50808356127](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808356127) both completed successfully. Account 5 recorded **PASS — independent source review** on this exact candidate ([comment 6441613733](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/49#issuecomment-6441613733)). The PASS does not authorize final release, main-branch integration or deployment. The application workflow was a normal PR-event run rather than PR #32's manual strict gate, and authenticated Forge CLI lint was skipped in the platform workflow.

The earlier PR #46 and #47 candidate checks each had one adapter test-fixture failure involving `Blocks` versus stubbed `Relates`. Those are older candidate results; PR #49's later green automated workflows and candidate-specific source-review PASS are the latest evidence, but do not provide final release authorization.

The historical Account 5 **FAIL** on candidate `407aab5e85d92404c98f6201872aa07f8748e541` remains valid only for that earlier snapshot. It is not contradictory to the previous PR #44 PASS and does not apply to PR #49.

Remaining blockers are clean PR #32 integration and exact-head normal CI, then Account 4's final PR #23 rebase and integrated CI; the manual PR #32 `workflow_dispatch` with `validation_mode=integrated-release` is a separate final gate, manual PR #32 `workflow_dispatch` with `validation_mode=integrated-release`, authenticated Forge CLI lint, owner-authorized non-production deployment/installation, real Custom Entity Store index and transaction/persistence verification, scheduled retention execution, explicit data-owner approval for the 90-day detailed-record retention policy, two-manager/live Jira acceptance including same-key recovery, manual page-launch verification, external sharing, judge installation link and public demo. No data-owner approval for the 90-day retention policy is recorded. No deployment, production access or live acceptance is claimed. PR #44 and PR #49 are disposable candidates and must not be merged.

## References

- [Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules)
- [Forge app distribution and installation links](https://developer.atlassian.com/platform/forge/distribute-your-apps/)
- [Promote an existing Forge app to staging or production](https://developer.atlassian.com/platform/forge/staging-and-production-apps/)
- [Forge CLI install command](https://developer.atlassian.com/platform/forge/cli-reference/install/)
- [Forge scopes](https://developer.atlassian.com/platform/forge/manifest-reference/scopes-forge/)
- [Jira product scopes](https://developer.atlassian.com/platform/forge/manifest-reference/scopes-product-jira/)
- [Jira global page module](https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-global-page/)
