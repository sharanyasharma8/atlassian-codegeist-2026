# Judge setup

## Release status

**Current source baseline:** `main` is `0ff10f8e40983577faaabc104d51749fdb573457`. PRs #21, #28, #34, #32 and #23 are merged. PR #23 source head was `a66aa5aca3c44b3502326bb37f415339f60e79d7`; Account 5 recorded **PASS — independent source/security review** on that exact head ([review](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/23#pullrequestreview-6443841173)).

### Integrated automated evidence

- Application PR run [50830609951](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830609951) on `a66aa5aca3c44b3502326bb37f415339f60e79d7`: **176/176**, zero failures and zero skips.
- Strict PR-head integrated-release dispatch [50831283165](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50831283165) on `a66aa5aca3c44b3502326bb37f415339f60e79d7`: **176/176**, zero failures and zero skips. `validation_mode=integrated-release` completed required-file preflight, structural manifest validation, JSX build, ESLint/no-undef, syntax checks and all eight fixed test groups.
- Forge platform validation [50830610054](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830610054) on `a66aa5aca3c44b3502326bb37f415339f60e79d7`: **140/140**, zero failures and zero skips; structural manifest validation passed. Authenticated Forge CLI lint was skipped.
- Post-merge main Application run [50841256170](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50841256170) on `0ff10f8e40983577faaabc104d51749fdb573457`: **176/176**, zero failures and zero skips. This is a normal main Application run, not a strict integrated-release dispatch.

The strict PR-head pass is not a strict final-main pass. A new strict dispatch on the main SHA created after this documentation PR merges remains required. The project is **BLOCKED / NOT READY** until the release gates below have evidence.

### Release gates not yet satisfied

Authenticated Forge CLI lint; final-main strict dispatch after this docs PR merges; authorized non-production deployment; both Custom Entity Store indexes observed ACTIVE; hosted storage and transaction verification; live two-manager Jira acceptance; scheduled retention execution; explicit 90-day retention-policy approval; independent judge installation link; public demo; and completed Devpost submission are outstanding. No live Forge installation or Jira acceptance is claimed.

## Local runtime and validation setup

Use a complete checkout of the integrated `main` source. The Forge manifest specifies Node.js 26 (`nodejs26.x`); use Node.js **26.x** and npm. Run commands from the repository root. The checkout must include `manifest.yml`, `package.json`, `package-lock.json`, `src/frontend`, the Forge entry point, resolver/adapter source and validation scripts.

### Install and run the repository tests

```bash
node --version
npm --version
npm ci
npm run validate:manifest
npm test
```

`npm ci` installs the committed lockfile. `npm run validate:manifest` runs structural checks for app identity, modules, runtime, scopes, storage declarations and deployment workflow. `npm test` runs the package script's contract, engine, fixture, resolver, adapter and manifest-regression tests. These tests use synthetic records and controlled harnesses; they do not contact or verify a live Jira tenant.

### Run the complete integrated frontend checks

The normal package `npm test` command does not include all three frontend regression suites or the frontend JSX/lint checks. For parity with the eight strict application suites, run:

```bash
node --test \
  tests/contracts.test.mjs \
  src/engine/analysis.test.mjs \
  tests/fixtures.test.mjs \
  src/resolvers/core.test.mjs \
  src/jira/adapter-core.test.mjs \
  src/frontend/approval-validation.test.mjs \
  src/frontend/approval-results.test.mjs \
  src/frontend/execution-pack.test.mjs
```

The strict GitHub Actions workflow additionally runs:

```bash
npx --yes esbuild src/frontend/index.jsx --bundle --loader:.jsx=jsx --format=esm --external:react --external:@forge/react --external:@forge/bridge --outfile=/tmp/forge-frontend-check.js
npx --yes eslint@10.17.0 --no-config-lookup --config src/frontend/eslint.config.mjs src/frontend/index.jsx
```

For final release evidence, run `.github/workflows/app-module-tests.yml` manually from the final integrated `main` SHA with `validation_mode=integrated-release`. A PR-head strict pass does not substitute for a post-merge main run.

### Forge CLI authentication

Use an Atlassian account authorized to access the existing registered Forge app. Authenticate interactively, then run:

```bash
npx --yes @forge/cli@16.2.0 login
npx --yes @forge/cli@16.2.0 lint --non-interactive --verbose
```

CI uses protected GitHub Actions secrets `FORGE_EMAIL` and `FORGE_API_TOKEN` with `FORGE_NON_INTERACTIVE=on`. Store credentials only in protected secrets; never commit them, place them in fixtures or expose them in a recording. A structural manifest pass is not authenticated Forge CLI lint. The latest platform run skipped authenticated lint because the secrets were not configured.

### Authorized non-production deployment

Only the app owner may authorize installation of the existing registered app on a non-production Jira Cloud test site. After the required source/CI gates and authenticated CLI lint pass, use the repository's **Deploy Forge app to development** workflow (`.github/workflows/forge-dev-deploy.yml`) with `workflow_dispatch`:

1. Enter the explicitly authorized non-production Jira Cloud hostname.
2. Choose `install` for first installation or `upgrade` for an existing development installation.
3. Set `confirm_authorized_nonprod` to `true` only after confirming the target is non-production and approving the declared scopes.
4. Confirm the protected Forge credentials are configured.

The workflow is restricted to `main`, targets the `development` environment and is configured to wait for both `efo-approval` indexes (`leaseExpiresAt` and `by-schema-status-completed-at`) to become `ACTIVE`. This workflow configuration is not evidence that deployment has happened or that the indexes are currently active. A person must open the Jira global page and complete live acceptance after installation.

Do not deploy or install from a pull-request or disposable candidate branch. Do not use a production/customer Jira site for test data or fault injection.

## What a judge needs

The judge environment requires:

- A Jira Cloud site where the installer has site-administrator rights.
- Access to the production Forge installation link issued by the app owner.
- At least one customer-facing Jira project and one engineering Jira project.
- Test issues, changelog history and assigned-work data prepared in those projects.
- A Jira user who can browse the selected issues and, for the approval test, create issues, assign issues and link issues in the target engineering project.

The repository JSON files under `fixtures/` are synthetic analysis/evaluation inputs, not a pre-seeded Jira dataset. They are not imported or synchronized into a Jira site automatically, and the application does not provide a fixture-import or Jira-seeding action. Prepare real Jira issues and changelog records manually in the non-production test site using the scenarios below. `fixtures/ground-truth.json` is an evaluation reference only; never copy its expected classifications into application results.

## Forge deployment and sharing

These steps are release tasks for the app owner. Source integration and successful CI do not authorize deployment.

### Verify the integrated source first

1. Current `main` is `0ff10f8e40983577faaabc104d51749fdb573457`. PRs #21, #28, #34, #32 and #23 are merged.
2. PR #23's exact source head was `a66aa5aca3c44b3502326bb37f415339f60e79d7`. Account 5 recorded an exact-head source/security PASS. Its Application run passed 176/176, strict PR-head integrated-release run passed 176/176, and Forge platform run passed 140/140.
3. The strict integrated-release run was on the PR head, not final main. After this documentation PR merges, run `.github/workflows/app-module-tests.yml` on the resulting main SHA with `validation_mode=integrated-release`. Authenticated Forge CLI lint remains a separate outstanding gate.
4. Do not rebase or reopen PR #23. Its source integration is complete.

### Authorized non-production verification

Only the app owner may deploy the existing registered app to an explicitly authorized non-production Jira Cloud test site. After the strict main gate and authenticated Forge CLI lint pass, use **Deploy Forge app to development** (`.github/workflows/forge-dev-deploy.yml`) from `main`:

1. Enter the approved Jira Cloud test hostname.
2. Choose `install` or `upgrade` as appropriate.
3. Set `confirm_authorized_nonprod` to `true` only after confirming the site is non-production and approving the manifest scopes.
4. Confirm protected Forge credentials are configured.

The workflow validates the manifest, runs authenticated Forge CLI lint, deploys to the `development` environment, waits for both `efo-approval` indexes (`leaseExpiresAt` and `by-schema-status-completed-at`) to become `ACTIVE`, and verifies that the install is listed for the selected site. The workflow is restricted to `main`. Its existence is not evidence of deployment; retain the actual run/artifact and index-state output.

Then manually open the Jira global page and complete the two-manager, storage, transaction and retention acceptance in this guide. The deployment workflow explicitly does not verify app launch in the Jira UI.

### Public judge distribution

A development installation is not a judge installation link. After the non-production acceptance passes, the app owner must separately complete the approved production deployment and Forge distribution/sharing process for the existing registered app. Atlassian requires a production-deployed app before its installation link can be shared.

1. In the Atlassian Developer Console, open the existing registered app and select **Distribution**.
2. Under **Distribution controls**, select **Edit**. Choose **Sharing** for judges outside the app owner's organisation. Choose **Sharing within organization** only for installing administrators belonging to that organisation.
3. Select Jira as the product, save the settings and copy the installation link generated by the Developer Console.
4. Test the link from an independent account that is not an app contributor and install it on a separate Jira Cloud test site.

No production deployment, external sharing, independently tested judge link or completed judge installation is currently verified. Do not put an app ID, development URL or guessed installation link in the submission. Add a link to these documents only after the app owner has confirmed the actual deployment, sharing setting and independent test.

See [Atlassian's Forge distribution guide](https://developer.atlassian.com/platform/forge/distribute-your-apps/) for current distribution requirements.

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

**BLOCKED / NOT READY FOR JUDGE INSTALLATION.** PRs #21, #28, #34, #32 and #23 are merged to main `0ff10f8e40983577faaabc104d51749fdb573457`. Account 5's exact-head source/security PASS applies to PR #23 head `a66aa5aca3c44b3502326bb37f415339f60e79d7` only ([review](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/23#pullrequestreview-6443841173)).

Automated evidence is recorded separately:

- PR Application [50830609951](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830609951): 176/176 on `a66aa5aca3c44b3502326bb37f415339f60e79d7`.
- Strict PR-head `integrated-release` dispatch [50831283165](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50831283165): 176/176 on `a66aa5aca3c44b3502326bb37f415339f60e79d7`, zero failures/skips; required-file preflight, structural manifest checks, JSX build, ESLint/no-undef, syntax and all eight suites passed.
- Forge platform [50830610054](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830610054): 140/140 on `a66aa5aca3c44b3502326bb37f415339f60e79d7`, zero failures/skips; authenticated Forge CLI lint skipped.
- Post-merge main Application [50841256170](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50841256170): 176/176 on `0ff10f8e40983577faaabc104d51749fdb573457`, zero failures/skips. This is not a strict dispatch.

The strict check on PR #23 head is not a strict check on final main. Run the strict workflow on the main SHA after this docs PR merges.

Still outstanding: authenticated Forge CLI lint; final-main strict dispatch; authorized non-production deployment; both indexes ACTIVE; hosted storage and transaction verification; live two-manager Jira acceptance; scheduled retention execution; explicit 90-day retention-policy approval; independent judge installation link; public YouTube demo shorter than five minutes; completed Devpost submission; and manual Jira page-launch verification.

The JSON fixtures are not an installable Jira dataset. Unit tests and controlled adapter/storage harnesses do not establish live Jira behavior. A judge must receive an independently tested installation link, a real app environment and the detailed setup prerequisites above. Do not use an app ID, development URL or guessed link as a substitute.

## References

- [Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules)
- [Forge app distribution and installation links](https://developer.atlassian.com/platform/forge/distribute-your-apps/)
- [Promote an existing Forge app to staging or production](https://developer.atlassian.com/platform/forge/staging-and-production-apps/)
- [Forge CLI install command](https://developer.atlassian.com/platform/forge/cli-reference/install/)
- [Forge scopes](https://developer.atlassian.com/platform/forge/manifest-reference/scopes-forge/)
- [Jira product scopes](https://developer.atlassian.com/platform/forge/manifest-reference/scopes-product-jira/)
- [Jira global page module](https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-global-page/)
