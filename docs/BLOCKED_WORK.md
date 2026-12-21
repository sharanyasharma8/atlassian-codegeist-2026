# Release blockers and integration register

**Status date:** December 21, 2026

**Release status: FAIL / NOT READY.**

This register separates source-level security review, branch CI, cross-module integration, Forge validation, deployment, live Jira acceptance and submission deliverables. Passing independent branch tests does not establish that the branches work together or that the app is ready for judges.

## Evidence ledger

Test counts belong to the exact source and workflow run. Branch-level results are not cumulative and are not an integrated candidate result.

### Accepted main baseline

- Main commit: `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`.
- [Run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752): **74/74 passed, 0 failed**.

### Current independent branch CI and Account 5 review

| Component | Exact head | Exact-head CI | Independent QA |
|---|---|---|---|
| Backend PR #21 | `d5d529c7e231ae370d8d61675a953f3f9722a747` | [50792512683](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792512683): **115/115 application**; [50792512665](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792512665): **9/9 contract** | PASS for resolver/security logic. This is not final release sign-off. |
| Jira adapter PR #28 | `bc42fed71d628bdef9f5f7a191576f63b9219352` | [50796737682](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796737682): **138/138 application**; [50796737571](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796737571): **9/9 contract** | PASS. Rebased directly on PR #21; real adapter-to-resolver 403 redaction regression present. |
| Frontend PR #23 | `596f95f0e8dcab1f005152127724096b97d09bad` | [50796368064](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368064): **111/111 application**; [50796368253](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368253): **9/9 contract** | PASS for keyless redaction and same-cluster issue-detail suppression. |
| Forge platform PR #34 | `9f61602b613515690944205d5fd533ebf602071d` | [50796467950](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796467950): structural manifest validation and **115/115 tests**, 0 failed, 0 skipped | PASS for manifest/schema source review. Authenticated Forge CLI lint was skipped because credentials were unavailable. |
| Consolidated release CI PR #32 | `d558d4b5251c365e1faf6e7ef0661741716974eb` | [50800534288](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50800534288): **74/74 passed**. Normal PR development mode. Strict preflight/platform validation skipped; frontend entry and ESLint config absent, so JSX and ESLint skipped. Five existing test groups ran. Not integrated validation. | No final release verdict until Account 5 reviews the exact strict combined candidate. |

### Backend privacy and approval storage

The frozen backend writes immutable `originatingAccountId` on the initial reservation. Before an issue key exists, only the originating manager may receive saved pending/conflict intent. Another manager receives one minimal redacted `created[]` acknowledgement and no same-cluster pending, failure or conflict details.

After an issue key exists, the resolver checks visibility through the requesting manager's current Jira context. Only a plain object containing exactly `visible: true` authorizes saved details. Denied, thrown, malformed, non-plain or extended responses fail closed. Tests cover completed replay, pending/conflict denial, claim-loser denial and expired-reservation denial.

Account 5 reviewed PR #21 head `d5d529c7e231ae370d8d61675a953f3f9722a747` as **PASS** for resolver/security logic. The 90-day detail retention and schema-version-3 tombstone tests pass. Project/data-owner approval and live Custom Entity Store transactions, index behavior and scheduled trigger execution remain unverified.

### Adapter and cross-layer visibility

PR #28 head `bc42fed71d628bdef9f5f7a191576f63b9219352` is based directly on the frozen backend. Account 5 reviewed the adapter as **PASS**. It exports `checkEngineeringIssueVisibility({ issueKey })` through the current-user `api.asUser().requestJira()` binding, checks exact issue-key identity, returns only minimal visibility results and fails closed for network/5xx or malformed responses.

The real `createJiraAdapter()` to `createResolverHandlers()` regression returns 403 for Manager B and asserts one exact minimal redacted acknowledgement with no issue key, URL, assignee, customer issue keys, saved summary or Jira error text. The same head also has passing duplicate-page/conflict, active-work field-minimization and asymmetric `Blocks` direction/idempotency regressions.

### Frontend privacy

PR #23 head `596f95f0e8dcab1f005152127724096b97d09bad` passed JSX bundling, frontend undefined-variable checks, syntax checks and its application/shared-contract workflows. Account 5 reviewed the frontend branch as **PASS**. The UI sanitizes the minimal keyless redaction response before view-model construction and suppresses same-cluster created, pending, failure and conflict details. PR #23 remains draft until the release candidate is assembled.

### Forge platform and manifest

PR #34 head `9f61602b613515690944205d5fd533ebf602071d` preserves the registered App ID and includes the Forge global page, resolver mapping, required scopes, `originatingAccountId`, retention and lease indexes, daily retention trigger, retention function export and 900-second timeout. The validator and its test require the originating-account schema field. Account 5's source-level manifest/schema review is **PASS**.

Platform run [50796467950](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796467950) passed `npm ci`, structural manifest validation and 115/115 tests. Authenticated Forge CLI lint and its enforcement step were skipped because `FORGE_EMAIL` and `FORGE_API_TOKEN` were not configured. No authenticated lint, deployment, real Custom Entity Store registration/index activation, origin-account persistence round trip, scheduled invocation or Jira-site installation has been verified.

### PR #32 consolidated CI and strict release mode

PR #32 remains the preferred release documentation and common application workflow. The workflow path filters include manifest/package files, both Forge workflows, app entrypoint, all scripts, shared/engine/Jira/resolver/frontend sources, tests, fixtures, README and docs.

In manual `workflow_dispatch` mode with `validation_mode=integrated-release`, the required-file preflight includes all existing frontend/backend files and test suites plus:

- `manifest.yml`
- `package.json` and `package-lock.json`
- `src/index.js`
- `scripts/validate-forge-manifest.mjs` and its test
- `.github/workflows/forge-platform-check.yml`
- `.github/workflows/forge-dev-deploy.yml`

After preflight, strict mode runs `npm ci`, `npm run validate:manifest` and `node --test scripts/validate-forge-manifest.test.mjs`, then the JSX build, mandatory ESLint/no-undef, syntax checks and all eight fixed application/frontend test groups. A missing platform or application file fails before tests. Development mode remains conditional.

Strict mode has **not** been run on a combined candidate. Account 5 has not yet assembled the integrated candidate. The failed audit snapshot `237a91c61310f4bbdf8e9f1b710c43d403878348` is not suitable: its resolver/adapter source is stale and its application run [50771644283](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771644283) failed. Do not dispatch against it.



## Corrected security and adapter status

### PR #21 resolver security: PASS at branch level

The frozen backend head `d5d529c7e231ae370d8d61675a953f3f9722a747` corrects the earlier no-issue-key disclosure:

- The initial reservation stores immutable `originatingAccountId`. Lease recovery may change `reservedByAccountId`, but that mutable owner does not grant cross-manager access.
- Before an issue key exists, only the originating manager receives saved pending/conflict intent. Another manager receives one minimal redacted `created[]` acknowledgement and no same-cluster `pending[]`, `failures[]` or `conflicts[]` details.
- Once an issue key exists, the resolver calls `checkEngineeringIssueVisibility({ issueKey })` in the invoking user's Jira context. Only a plain object with exactly one own key, `visible: true`, authorizes details. Denied, thrown, malformed, non-plain or extended responses fail closed.
- Tests cover completed, pending/conflict, claim-loser and expired-reservation denial paths, including the initial held-create/no-key race, immutable-origin behavior, transient/malformed visibility responses and duplicate-prevention tombstones.

Account 5's exact-head review records the backend resolver/security logic as **PASS**. It explicitly states that this is not final release sign-off. The review also notes that real Forge Custom Entity Store transactions, scheduled invocation and persisted `originatingAccountId` are not verified until platform integration and live acceptance.

### PR #28 adapter: independent review PASS

PR #28 head `bc42fed71d628bdef9f5f7a191576f63b9219352` is rebased directly onto PR #21 head `d5d529c7e231ae370d8d61675a953f3f9722a747`. Its intended five-file adapter/test scope is preserved. Application and shared-contract workflows passed 138/138 and 9/9.

Account 5's independent review is **PASS** for the visibility adapter contract, duplicate-page/conflict coverage, active-work request fields, asymmetric `Blocks` direction/idempotency and the real adapter-to-resolver 403 denial. The integration test uses the actual `createJiraAdapter()` inside `createResolverHandlers()`, returns 403 on Manager B's issue GET and asserts the exact redacted response with no issue-specific leakage.

The adapter remains an open unmerged dependency in the release stack. Do not treat its branch PASS as combined release approval.


### PR #23 frontend privacy: PASS at branch level

The frontend consumes the agreed minimal no-key acknowledgement:

```js
{ clusterId, status: "completed", alreadyProcessed: true, redacted: true }
```

Account 4 confirmed that the mapper sanitizes this response before view-model construction and suppresses same-cluster issue-specific created, pending, failure and conflict details. Account 5's frontend privacy re-review is **PASS**. PR #23's own CI also passed JSX bundling, ESLint and all three frontend regression suites. PR #23 remains draft and must be integrated only after the backend and adapter dependency stack is aligned.

## Forge manifest and platform status

PR #34 head `9f61602b613515690944205d5fd533ebf602071d` has a source-level manifest/schema PASS from Account 5. The registered App ID, Jira global page and resolver mapping, required scopes, `efo-approval` entity attributes including `originatingAccountId`, `leaseExpiresAt` index, composite retention index, daily trigger, retention function export and 900-second timeout are present and checked by `scripts/validate-forge-manifest.mjs`.

Exact platform run [50796467950](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796467950) passed locked dependency installation, structural validation and 115/115 tests. Authenticated Forge CLI lint was skipped due to missing protected credentials. PR #34 remains draft. No authenticated lint, deploy, Custom Entity Store round trip, index activation, scheduled invocation or live Jira installation is verified.



## PR #32 consolidated CI and strict release workflow

PR #32 is the preferred consolidated documentation and common application workflow. PR #22 is superseded and closed unmerged; do not merge it separately.

The consolidated app workflow path filters include `manifest.yml`, `package.json`, `package-lock.json`, both Forge workflows, `src/index.js`, `scripts/**`, all frontend/shared/engine/Jira/resolver source trees, tests, fixtures, README and docs. The normal PR development run on head `d558d4b5251c365e1faf6e7ef0661741716974eb` passed 74/74 in [run 50800534288](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50800534288). Strict preflight and manifest checks were skipped for the pull-request event; frontend JSX and lint skipped because the source/configuration were absent.

Manual `workflow_dispatch` with `validation_mode=integrated-release` now requires the complete frontend, backend and platform file set. It runs `npm ci`, `npm run validate:manifest`, `node --test scripts/validate-forge-manifest.test.mjs`, mandatory JSX bundling, ESLint/no-undef, syntax checks and all eight fixed application/frontend test groups. The eight groups are contracts, engine, fixtures, resolver, Jira adapter, frontend approval validation, frontend approval results and frontend execution pack. Missing files fail preflight. Development mode remains conditional.

The manifest validator checks registered App ID, global Jira page/resolver wiring, required scopes, `efo-approval` attributes including `originatingAccountId`, both indexes, daily trigger, retention function export and timeout. The standalone manifest test guards the origin-account schema field.

Strict mode has **not** been run on the exact integrated candidate because Account 5 has not assembled that candidate. Once it is available, dispatch this workflow on the exact candidate ref and record source SHA, run URL, all suites executed, total test count and any skipped steps. Do not substitute independent branch runs or the historical temporary candidate.


## Historical temporary integrated candidate

Account 5's final verdict on temporary PR #36 applies to exact candidate `407aab5e85d92404c98f6201872aa07f8748e541` only:

- Backend snapshot: `ba022a557e3a947a53a2f13a774e2c7eaab0e404`.
- Adapter snapshot: `b540b9473f7715d7bec47665643f5571a37f1ec1`.
- Frontend snapshot: `cc837c66c521cf660edffdcc63d7af2f5f0e1ea0`.
- Docs/CI snapshot: `2da3b767a7079ad7448746fc9ff8b9072fcc2e81`.
- [Run 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876): **150/150 passed, 0 failed, 0 skipped**.
- Account 5 verdict: **FAIL — release not approved**. PR #36 was closed unmerged.

Preserve this historical verdict, but do not apply it as an independent verdict on the later branch heads. The new branch-level reviews above do not turn the old candidate into a current candidate or a release approval.

## Remaining release gates

1. Account 5 assembles a disposable integrated candidate using the reviewed backend, adapter, platform and frontend heads plus PR #32's consolidated workflow.
2. Run PR #32's manual `workflow_dispatch` with `validation_mode=integrated-release` on that exact candidate. Record SHA, workflow URL, test count, all eight application/frontend suites, manifest validation tests and skipped steps.
3. Account 5 independently reviews the exact combined candidate. Branch-level PASS reviews do not substitute for this.
4. Configure protected Forge credentials and pass authenticated Forge CLI lint. Deploy to an authorized non-production Jira site.
5. Verify real Custom Entity Store transactions, persisted `originatingAccountId`, both index activations and daily scheduled retention execution. Obtain project/data-owner approval for 90-day detail retention.
6. Complete live Jira read/write, current-user issue visibility, manager-approved creation, assignment, linking, replay and recovery acceptance.
7. Enable external sharing, test the judge installation link on an independent Jira site, publish a public demo under five minutes and complete Devpost submission.



## Performance verification

The Jira API request-count audit is a bounded source-level control-flow analysis, not an observed latency benchmark. Live Forge invocation timings and Jira tenant traces are unavailable. Measure dashboard and approval operations on the deployed test app before making a performance guarantee.

## Integration control

PR #32 is the sole preferred documentation and consolidated CI candidate. PR #22 is superseded and closed without merging. No pull request is approved for merge by this register.