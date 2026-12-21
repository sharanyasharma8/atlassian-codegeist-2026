# Engineering Flow Orchestrator

Engineering Flow Orchestrator is a manager-facing Jira application designed to connect recurring customer problems with engineering work. It helps a manager inspect existing relationships, distinguish text-based possible matches from confirmed Jira links, and decide which uncovered problem clusters should become new engineering issues.

The reviewed source uses Forge UI Kit, Forge Resolver and Jira REST APIs in the current user's permission context. Production deployment and live Jira acceptance have not been verified.

## Workflow

1. Select one customer-facing Jira project, one engineering Jira project and a lookback period.
2. Retrieve the projects and issues visible to the current Jira user.
3. Group similar customer reports and show the evidence behind each cluster.
4. Separate recorded Jira relationships from possible text matches.
5. Identify clusters with no qualifying engineering match in the selected data.
6. Review historical assignee changes and current unresolved and overdue assigned-work counts.
7. Review or change the recommended owner.
8. Preview the engineering issue and its execution pack.
9. Explicitly approve one cluster. Each additional cluster requires a separate approval request.

A Jira link proves that a relationship is recorded. It does not prove resolution. A text match is a candidate, not a confirmed relationship. Assignment history is evidence of previous involvement, not expertise. Assigned-work counts are not measures of capacity or availability.

## Project status

### Accepted main baseline

The accepted main commit is `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`. Its application workflow passed **74/74 tests, 0 failed** in [run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752). This is the accepted-main baseline only.

### Current independent branch evidence

These results belong to separate branch heads. Do not add them together or describe them as an integrated result.

- **PR #21 backend**, head `d5d529c7e231ae370d8d61675a953f3f9722a747`: **115/115 application tests** and **9/9 shared-contract tests**, [runs 50792512683](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792512683) and [50792512665](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792512665). The no-issue-key cross-manager privacy path now uses immutable `originatingAccountId`; unauthorized managers receive one minimal redacted acknowledgement with no same-cluster pending, failure or conflict details. Existing-issue checks accept only a plain object containing exactly `{ visible: true }`; denials, transient exceptions and malformed results fail closed. Claim-loser and expired-reservation denial regressions are included. Account 5's independent review marks the backend resolver/security logic **PASS**, but explicitly does not grant final release sign-off. The 90-day retention and tombstone unit tests pass; real Forge storage behavior and data-owner approval remain outstanding.
- **PR #28 Jira adapter**, head `bc42fed71d628bdef9f5f7a191576f63b9219352`: **138/138 application tests** and **9/9 shared-contract tests**, [runs 50796737682](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796737682) and [50796737571](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796737571). The current-user `checkEngineeringIssueVisibility({ issueKey })` API and direct 200/403/404/network/5xx/malformed-response tests are present. Account 5 marked the visibility adapter contract and the duplicate-page, active-work-field and asymmetric `Blocks` direction regressions **PASS**. The remaining adapter blocker is one real adapter-to-resolver visibility-denial test. PR #28 is still based on backend commit `d5d529c7e231ae370d8d61675a953f3f9722a747`, not the frozen PR #21 head, and GitHub reports it unmergeable until rebase.
- **PR #23 frontend**, head `596f95f0e8dcab1f005152127724096b97d09bad`: **111/111 application tests** and **9/9 shared-contract tests**, [runs 50796368064](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368064) and [50796368253](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368253). JSX bundling, frontend ESLint and all three frontend regression suites passed. Account 4 confirmed the no-key redaction response follows the existing sanitizer; Account 5's frontend privacy re-review is **PASS**. PR #23 remains draft and is not integrated.
- **PR #34 Forge platform**, head `9f61602b613515690944205d5fd533ebf602071d`: [platform run 50796467950](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796467950) passed locked `npm ci`, structural manifest validation and **115 application tests, 0 failed, 0 skipped**. Authenticated Forge CLI lint was explicitly skipped because `FORGE_EMAIL` and `FORGE_API_TOKEN` were unavailable. The draft branch contains a root manifest and package lockfile, but its `efo-approval` entity is missing the required `originatingAccountId: string` attribute. PR #34 is still based on the older PR #21 head `d5d529c7e231ae370d8d61675a953f3f9722a747` and must be rebased.
- **PR #32 documentation CI**, revision `d98b1c270fcadd4d27387737dd90a3c0058524b5`: **74/74 tests passed, 0 failed**, [run 50798713578](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50798713578). This was a normal pull-request run, not a manual `workflow_dispatch`. The JSX bundle passed. The integrated-release preflight was skipped because the event was not a manual dispatch. The frontend ESLint configuration and three frontend helper/test pairs were absent, so ESLint and all three frontend regression suites did not run. The executed test command contained contracts, engine, fixtures, resolver and adapter tests only. This is not final frontend or integrated-release validation. Later documentation-only commits remain part of PR #32.

### Historical integrated QA verdict

Account 5's final verdict on temporary QA candidate `407aab5e85d92404c98f6201872aa07f8748e541` was **FAIL — release not approved**. Its [combined run 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876) passed **150/150 tests, 0 failed, 0 skipped**. That candidate used older PR #21, #28, #23 and #32 snapshots and PR #36 was closed unmerged. The verdict applies only to that exact older candidate. It is not a verdict on the latest branch heads and must remain in the project history.

### Integrated release candidate

A disposable integrated candidate is assembled on audit/account5-integrated-release-20261221; its strict Actions result is recorded separately.. The later audit branch `audit/account5-integrated-qa-20261221` at `237a91c61310f4bbdf8e9f1b710c43d403878348` is not that candidate: its resolver and adapter files differ from the current frozen branch files, it has no root manifest, and its application workflow run [50771644283](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771644283) failed. Do not dispatch the strict release workflow against that branch.

### Current release status

**FAIL / NOT READY.** The backend resolver security review, adapter unit/P2 review and frontend privacy review have passed at their respective branch heads. The stack is not integrated. PR #28 still needs rebasing and a real adapter-to-resolver denial regression. PR #34 still needs rebasing and the `originatingAccountId` manifest attribute. The exact combined candidate has not been built or independently reviewed. Forge CLI lint, deployment, external sharing, independent Jira installation, live Jira acceptance, a verified judge installation link and a public demo video remain outstanding.

PR #22 is superseded by PR #32 and is closed without merging. Do not merge #22 separately.

## Testing

The accepted main baseline can be run with:

    node --test tests/contracts.test.mjs src/engine/analysis.test.mjs tests/fixtures.test.mjs src/resolvers/core.test.mjs src/jira/adapter-core.test.mjs

The complete local suite for the reviewed feature branches, once integrated, is:

    node --test tests/contracts.test.mjs src/engine/analysis.test.mjs tests/fixtures.test.mjs src/resolvers/core.test.mjs src/jira/adapter-core.test.mjs src/frontend/approval-validation.test.mjs src/frontend/approval-results.test.mjs src/frontend/execution-pack.test.mjs

The common `.github/workflows/app-module-tests.yml` workflow in PR #32 retains the PR #23 frontend checks and adds the README and docs path filters from the documentation work. It uses Node 26, bundle-checks the Forge UI JSX, runs ESLint 10.17.0 for undefined-variable checks when the frontend files are present, syntax-checks the three frontend helper modules, and conditionally includes all three frontend regression tests:

- `src/frontend/approval-validation.test.mjs`
- `src/frontend/approval-results.test.mjs`
- `src/frontend/execution-pack.test.mjs`

The same application workflow runs shared contract, engine, fixture, resolver, adapter and frontend tests. In ordinary development mode, frontend lint and regression suites are conditional when their source/configuration is absent. A PR #32 documentation revision `d98b1c270fcadd4d27387737dd90a3c0058524b5` passed 74/74 tests in [run 50798713578](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50798713578). The JSX bundle passed, but the integrated-release preflight was skipped because this was a pull-request event rather than `workflow_dispatch`. The ESLint configuration and all three frontend helper/test pairs were absent, so frontend ESLint and all frontend regression suites did not run. The executed test command contained only contracts, engine, fixtures, resolver and adapter suites. Later edits in PR #32 are documentation-only; the manual `validation_mode=integrated-release` gate has not been run on a valid combined candidate.

Fixture tests use Jira-shaped synthetic records and separate expected labels from analysis inputs. Fixtures are not automatically imported into Jira and do not prove live behavior.

## Architecture and evidence

The frontend invokes shared resolver functions for project selection, project-scoped creation metadata, dashboard analysis and manager approval. Jira REST requests execute in the current user's permission context. The analysis engine uses the same text normalization, clustering, matching and recommendation functions for fixture records and normalized Jira records.

The implementation contract is in [docs/IMPLEMENTATION_CONTRACT.md](docs/IMPLEMENTATION_CONTRACT.md). Data interpretation and implementation details are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Approval reservations are documented in [docs/APPROVAL_STORAGE.md](docs/APPROVAL_STORAGE.md).

## Judge materials

- [Judge setup and installation procedure](docs/JUDGE_SETUP.md)
- [Acceptance test plan](docs/ACCEPTANCE_TESTS.md)
- [End-to-end acceptance checklist](tests/ACCEPTANCE.md)
- [Demo storyboard](docs/DEMO_STORYBOARD.md)
- [Judging strategy](docs/JUDGING_STRATEGY.md)
- [Submission copy draft](docs/SUBMISSION_COPY.md)
- [Codegeist submission checklist](docs/SUBMISSION_CHECKLIST.md)
- [Release blockers and integration order](docs/BLOCKED_WORK.md)

A verified production installation link and public YouTube video are not available. The project is not yet ready for judge installation or final submission.
