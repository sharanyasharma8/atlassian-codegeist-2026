# Release blockers and integration register

**Status date:** December 21, 2026

**Release status: BLOCKED / NOT READY.** PR #34 is integrated at `c2ca230100d20c3764d8c9af7702e07b717b85c5` after Account 5's exact-head PASS. PR #32 is rebuilt at `a836ed0c348e1c8c6a110a10fe1fdba9b3e3d316`, exactly 13 paths and one commit ahead / zero behind; normal Application CI [50828276016](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50828276016) passed 139/139. JSX/ESLint await PR #23 integration. Strict integrated-release validation, authenticated Forge CLI lint, deployment, live Jira acceptance and 90-day retention-policy approval remain outstanding.

## Accepted main baseline

- Accepted main: `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`.
- Baseline-only CI: 74/74 in [50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752).

## Latest component branch heads

| Component | Latest branch head | Reviewed/pinned evidence | Current qualification |
|---|---|---|---|
| Backend PR #21 | `d58919327770bd7eda354067f1eb55c7add1f207` | [50804246902](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50804246902): 115/115 application; [50804246821](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50804246821): 9/9 contract | PASS for resolver/security logic remains anchored to unchanged runtime `d5d529c7e231ae370d8d61675a953f3f9722a747`. `27d9994...` is JSDoc-only; d589 is docs-only. |
| Adapter PR #28 | merged main `1010aa95d7beadd2e29c0cc17c52dfc21bdeb7c7` (source head `265e53e97afd612f7c3d3b96099cb5658dddb5e0`) | Exact-head runs [50808404879](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808404879) and [50808540798](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808540798); post-merge main run [50817745386](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50817745386): each 139/139 | Merged after exact-head Account 5 source-review PASS. Five adapter-owned files. |
| Frontend PR #23 | `596f95f0e8dcab1f005152127724096b97d09bad` | [50796368064](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368064): 111/111 application; [50796368253](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368253): 9/9 contract | PASS for keyless redaction and same-cluster issue-detail suppression. |
| Forge platform PR #34 | merged main `c2ca230100d20c3764d8c9af7702e07b717b85c5` (reviewed source head `8c44ef2393f782d7ff38a704a6a437939435bea7`) | Exact-head runs [50817848598](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50817848598) and [50817858950](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50817858950): each 140/140; structural manifest validation passed | Account 5 exact-head PASS in [comment 6442439627](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/34#issuecomment-6442439627). Authenticated Forge CLI lint was skipped; no deployment or live acceptance. |
| PR #32 docs/workflow | `a836ed0c348e1c8c6a110a10fe1fdba9b3e3d316` on main `c2ca230100d20c3764d8c9af7702e07b717b85c5`; one commit ahead / zero behind; exactly 13 paths | Normal Application run [50828276016](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50828276016): 139/139, 0 fail, 0 skipped across five available suites | JSX/ESLint skipped until PR #23 frontend entry/config are merged; strict integrated-release mode makes them mandatory. |

Branch results are independent. Do not add test counts together.

## Platform and security implementation state

The backend runtime at `d5d529c...` persists immutable `originatingAccountId`. Before an issue key exists, a different manager receives only the minimal redacted acknowledgement. Once an issue key exists, saved issue details are returned only when the requesting manager's current-user Jira visibility check returns the exact plain `{ visible: true }` shape. Denied and inconclusive checks fail closed.

PR #34 was merged at `c2ca230100d20c3764d8c9af7702e07b717b85c5` after Account 5's exact-head PASS
- `.github/workflows/forge-dev-deploy.yml`
- `.github/workflows/forge-platform-check.yml`
- `.gitignore`
- `manifest.yml`
- `package-lock.json`
- `package.json`
- `scripts/validate-forge-manifest.mjs`
- `scripts/validate-forge-manifest.test.mjs`
- `src/index.js`

PR #34's nine-file platform-only diff is merged. Account 5's exact-head PASS is recorded in comment 6442439627. The two exact-head Forge platform runs each passed 140/140 and structural manifest validation; authenticated Forge CLI lint was skipped because protected credentials are unavailable.

## CI and release gates

### Normal pull-request CI

PR #32's old branch snapshot was

PR #49's Application module tests workflow [50808355862](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808355862) also completed successfully on candidate `8505ef63c8849644f3176f8aabba78e9054fada6`. It ran as a normal PR event, so strict integrated-release preflight and manifest-installation steps were skipped.

### Strict integrated-release validation

The consolidated `.github/workflows/app-module-tests.yml` has a separate manual `workflow_dispatch` input `validation_mode=integrated-release`. This is the strict application/platform completeness gate. It requires the full frontend/backend test files, JSX entry point and ESLint configuration, `manifest.yml`, package files, Forge entry point and validator, both Forge workflows, and all eight fixed application/frontend suites. Missing required files fail preflight. Strict mode runs plain `npm ci`, manifest validation and its regression test, strict syntax checks, JSX bundling, mandatory ESLint/no-undef, backend/shared syntax checks and all eight suites.

A successful normal `pull_request` run does not execute this gate. PR #49's green application workflow is not a manual strict dispatch. A manual strict `workflow_dispatch` against the exact integrated candidate has **not** been recorded.

### Authenticated Forge CLI lint

Authenticated Forge CLI lint is a separate credentialed validation. PR #49's Forge platform validation workflow [50808356127](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808356127) completed successfully for locked dependency installation, structural manifest validation and application tests, but its authenticated Forge CLI lint step was **skipped** because protected credentials were unavailable. Structural YAML validation is not a substitute for authenticated Forge CLI lint.

The authenticated step requires protected `FORGE_EMAIL` and `FORGE_API_TOKEN` credentials and `FORGE_NON_INTERACTIVE=on`; the command used by the platform workflow is `npx --yes @forge/cli@16.2.0 lint --non-interactive --verbose`. **Authenticated Forge CLI lint remains pending.**

### Live Forge/Jira acceptance

Live acceptance starts only after the integrated candidate passes the required software gates and the project owner explicitly authorizes a deployment to a non-production Jira Cloud site. The controlled development deployment must use the existing registered app, wait for both `efo-approval` indexes to become `ACTIVE`, and verify the installation on the authorized test site. Manual acceptance must then verify Jira reads, two-manager authorization, real Custom Entity Store persistence/transactions, create/assign/link behavior, partial-write recovery using the saved engineering issue key, and manual app launch.

No live deployment, index activation, hosted persistence/transaction verification, Jira write acceptance, same-key recovery acceptance or manual app launch is currently verified. A green CI workflow, strict unit-test run, CLI lint or fixture run alone is not live acceptance.

### Newer PR #49 candidate: Account 5 source-review PASS

PR #49 is a disposable draft at branch `qa/account3-combined-6436939`, exact head `8505ef63c8849644f3176f8aabba78e9054fada6`. Its Application module tests workflow [50808355862](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808355862) and Forge platform validation workflow [50808356127](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808356127) both completed successfully. Account 5 then recorded **PASS — independent source review** on this exact SHA in [PR #49 comment 6441613733](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/49#issuecomment-6441613733). This is a candidate-specific source/integration PASS, not final main-branch, deployment or release approval. The application workflow was a normal PR event, not a manual strict integrated-release dispatch; authenticated Forge CLI lint was skipped in the platform workflow. These results do not replace strict manual dispatch, authenticated CLI lint or live acceptance.

## Account 5 candidate verdicts and exact pins

### PR #44: PASS on its pinned snapshot only

- Candidate: `151fe39cf6aba01414ee8dcd4dcddbfbf5c78124`, based on accepted main.
- Backend runtime pin: `d5d529c7e231ae370d8d61675a953f3f9722a747`.
- Adapter production pin: `bc42fed71d628bdef9f5f7a191576f63b9219352`.
- Platform pin: `9f61602b613515690944205d5fd533ebf602071d`.
- Frontend pin: `596f95f0e8dcab1f005152127724096b97d09bad`.
- Release-docs pin: `d98b1c270fcadd4d27387737dd90a3c0058524b5`.

Candidate application run [50801872777](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50801872777) passed 175/175 application/frontend tests plus 1/1 manifest regression, zero failures/skips. Separate platform run [50801872767](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50801872767) passed 139/139. Account 5's final independent integrated source/security review is **PASS** on this exact candidate, comment [7912215634](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/44#issuecomment-7912215634). It is a candidate-specific pull-request strict run, not a manual dispatch. PR #44 remains disposable, draft and unmerged.

### PR #49: source-review PASS on exact candidate only

- Candidate SHA: `8505ef63c8849644f3176f8aabba78e9054fada6`.
- Application run [50808355862](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808355862) and platform run [50808356127](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808356127) completed successfully.
- Account 5's independent source-review verdict is **PASS** for this exact candidate only ([comment 6441613733](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/49#issuecomment-6441613733)). The reviewer explicitly states that this is not final main or deployment approval.
- The manual PR #32 integrated-release workflow was not run; authenticated Forge CLI lint was skipped; no deployment, Custom Entity Store index activation, scheduled retention or live Jira acceptance was performed.

### PR #46 and #47: older refreshed candidates failed one test

- PR #46 SHA `a381dfab10aac6ee8f0826c21c296dac9586b6cd`: app [50803177879](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50803177879) 175/176; platform [50803177908](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50803177908) 139/140.
- PR #47 SHA `07e04a6846f873c15614fa83619ec2c40b8eebc3`: app [50803614237](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50803614237) 175/176; platform [50803614364](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50803614364) 139/140.

Each has the same one failing test, `actual Jira adapter completes a manager-approved write after assignment and link retries`, at `src/resolvers/core.test.mjs:2513`. The overlay sends link type `Blocks` while the resolver test metadata stub advertises only `Relates`; validation rejects the test request before create, yielding 0 instead of the expected 1 created result. Account 5 identified a test-fixture metadata mismatch. Fix the test fixture in the adapter-owned integration-test scope, not the resolver runtime. No Account 5 final verdict is recorded for #46 or #47; PR #47 is disposable/draft/unmerged.

### Historical PR #36: FAIL preserved

Candidate `407aab5e85d92404c98f6201872aa07f8748e541` passed 150/150 in [50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876), but Account 5's verdict on that exact older snapshot was **FAIL — release not approved**. PR #36 is closed/unmerged. Preserve it only for that candidate.

## Remaining blockers

1. Merge PR #32 after its exact-head normal check passed; then ask Account 4 to rebase PR #23 last and run final integrated validation.
2. After PR #32 merges, have Account 4 rebase PR #23 last and run the final integrated validation after that merge.
3. After PR #23 integration, run the consolidated workflow's strict `workflow_dispatch` with `validation_mode=integrated-release` against the complete integrated source tree and record all eight suites, JSX, ESLint/no-undef and any skips.
4. Configure protected Forge credentials and pass authenticated Forge CLI lint. The two exact-head #34 platform CI runs skipped this credentialed step.
5. After software gates pass, obtain explicit project-owner authorization for development deployment to a non-production Jira site. Verify both Custom Entity Store indexes are ACTIVE and run the approved hosted persistence, transaction, cursor, tombstone and two-manager checks.
6. Obtain explicit project/data-owner approval for the 90-day detailed-record retention policy. No data-owner approval is currently recorded; the branch implementation and automated tests do not imply approval.
7. Complete live Jira read/approval/create/assignment/link and same-key partial-write recovery acceptance, manual page launch, independent installation, external sharing, judge installation link and public demo.

PR #49's candidate-specific source-review PASS does not close any of these release gates.
