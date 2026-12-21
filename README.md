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

Test counts below are tied to exact commits and workflows. They are separate results and must not be added together.

### Accepted main baseline

The accepted main commit `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5` passed **74/74 tests, 0 failed** in [run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752). This remains the accepted main baseline.

### Current independent feature branches

- **PR #21 approval backend**, latest head `e473f9093499dc9fbf11b01abafcbe17e32b090b`: **109/109 application tests** and **9/9 contract tests**, [runs 50788784450](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788784450) and [50788784443](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788784443). The resolver now calls `checkEngineeringIssueVisibility({ issueKey })` before returning saved issue details, fails closed and emits the minimal redacted result. Tests cover completed replay, denied pending/conflict paths and the 90-day tombstone. However, the matching method is not yet exported by the current PR #28 Jira adapter. The real adapter-to-resolver security path is therefore not yet verified. Account 5 has been asked to re-review this exact backend head; no new verdict is recorded yet.
- **PR #28 Jira adapter**, latest head `d5bcc289d2480d2fd789bd565203023e29c8185c`: **118/118 application tests** and **9/9 contract tests**, [runs 50787139936](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787139936) and [50787140321](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787140321). Its latest code and tests address cross-page duplicate issue keys, conflicting duplicate records, active-work field minimization and reverse directional-link retry. It still does not export `checkEngineeringIssueVisibility({ issueKey })`. PR #28 remains based on obsolete PR #21 head `dd9c1da4b70025c3725b1b478b58cb34e45d8a02`, while current PR #21 is `e473f9093499dc9fbf11b01abafcbe17e32b090b`. GitHub reports PR #28 unmergeable, 6 commits ahead and 5 behind. Rebase and rerun both workflows.
- **PR #23 frontend**, latest head `b420d590279d9f5d9e8b23a63b02530491577fac`: **110/110 application tests** and **9/9 contract tests**, [runs 50788489433](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788489433) and [50788489487](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788489487). JSX bundling, frontend ESLint and all three frontend regression suites passed. An intermediate duplicate-declaration build failure was fixed before this head. PR #23 contains all seven PR #20 commits and remains draft. Its redacted-result UI does not replace the adapter visibility method.

### Temporary integrated QA candidate

Account 5's final independent verdict on temporary QA PR #36 is **FAIL — release is not approved**.

The exact candidate was commit `407aab5e85d92404c98f6201872aa07f8748e541`, based on main `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`. It combined PR #21 head `ba022a557e3a947a53a2f13a774e2c7eaab0e404`, PR #28 head `b540b9473f7715d7bec47665643f5571a37f1ec1`, PR #23 head `cc837c66c521cf660edffdcc63d7af2f5f0e1ea0` (including PR #20), and PR #32 docs/CI snapshot `2da3b767a7079ad7448746fc9ff8b9072fcc2e81`.

The combined workflow [run 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876) passed **150/150 tests, 0 failed, 0 skipped**. JSX bundling, frontend ESLint, syntax checks and the combined contract, engine, fixture, resolver, adapter and frontend test groups succeeded. Temporary PR #36 was closed unmerged.

This 150-test result belongs only to candidate `407aab5`. It is not the accepted-main 74-test baseline, not the sum of independent branch runs, and not a result on main or the current branch heads. It used the earlier PR #21, PR #28 and PR #23 snapshots, so it does not include the later resolver visibility/retention work, adapter corrections or frontend redaction hardening. Passing tests did not clear the security, adapter or platform findings. Account 5 has not issued a new verdict for the later heads.

### Current release findings and platform status

**P1 — completed-approval replay authorization.** PR #21 now contains resolver-side authorization through `checkEngineeringIssueVisibility({ issueKey })`, before completed, pending/conflict and recovery paths return saved issue details. Denied or inconclusive checks produce a minimal redacted result. The resolver tests pass on head `e473f909...`. However, PR #28's current adapter does not yet implement/export that method. The real current-user Jira GET, 200/403/404 handling and adapter-to-resolver no-leak path remain unverified. Account 5 re-review of the new backend head is pending.

**P1 — authenticated Forge and live acceptance.** PR #34 is still draft at head `3e1b5aad4fd786bed34330de29ac5af07e417358`, based on old PR #21 head `ba022a557e3a947a53a2f13a774e2c7eaab0e404`, not current head `e473f909...`. Its successful [platform workflow run 50786240549](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50786240549) passed structural manifest validation and **105/105 application tests**. Authenticated Forge CLI lint and its enforcement step were **skipped** because `FORGE_EMAIL` and `FORGE_API_TOKEN` were not configured. Authenticated lint, deployment, independent Jira installation and live Jira acceptance remain unverified.

**P2 — adapter corrections.** The latest PR #28 head now includes code and targeted tests for duplicate Jira issue keys across pages, fail-closed handling of conflicting records, active-work fields without descriptions, and exact directional-link retry. Its 118/118 and 9/9 runs passed. These changes post-date the 150-test candidate and require rebase onto the current backend plus Account 5 re-review before they are QA-cleared.

**P2 — completed approval retention.** PR #21 latest head implements 90-day retention for detailed completed records and compaction to a durable schema-version-3 tombstone containing operation identity and terminal state. The 90-day tombstone regression passes in the 109-test run. Project and data-owner approval, Account 5 re-review, and live Custom Entity Store/scheduled-trigger validation remain outstanding.

**P2 — stale dependencies.** PR #28 is based on old PR #21 head `dd9c1da...`; PR #34 is based on `ba022a...`. Both must be rebased and retested against the reviewed current backend head before integration.

PR #22 remains open and superseded. Do not merge PR #22 as a separate copy. Close it only after PR #32 is accepted.

The project is **not judge-ready**. Production deployment, external sharing, a verified installation link, independent Jira installation, live Jira read/write acceptance and a public demo video have not been verified.

## Testing

The accepted main baseline can be run with:

    node --test tests/contracts.test.mjs src/engine/analysis.test.mjs tests/fixtures.test.mjs src/resolvers/core.test.mjs src/jira/adapter-core.test.mjs

The complete local suite for the reviewed feature branches, once integrated, is:

    node --test tests/contracts.test.mjs src/engine/analysis.test.mjs tests/fixtures.test.mjs src/resolvers/core.test.mjs src/jira/adapter-core.test.mjs src/frontend/approval-validation.test.mjs src/frontend/approval-results.test.mjs src/frontend/execution-pack.test.mjs

The common `.github/workflows/app-module-tests.yml` workflow in PR #32 retains the PR #23 frontend checks and adds the README and docs path filters from the documentation work. It uses Node 26, bundle-checks the Forge UI JSX, runs ESLint 10.17.0 for undefined-variable checks when the frontend files are present, syntax-checks the three frontend helper modules, and conditionally includes all three frontend regression tests:

- `src/frontend/approval-validation.test.mjs`
- `src/frontend/approval-results.test.mjs`
- `src/frontend/execution-pack.test.mjs`

The same application workflow runs the shared contract, engine, fixture, resolver and Jira adapter tests. The three frontend regression files and ESLint step are conditional when their source and configuration are absent from a docs-only branch. They all executed successfully in the temporary integrated candidate's 150/150 run and in the latest PR #23 frontend branch run. The refreshed PR #32 docs-only head `2e7664ddbcb9cca1f294117bd11ac38eee1d6b2d` passed 74/74 tests, 0 failed and 0 skipped in [run 50789736996](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50789736996). That docs-only run does not represent the integrated frontend feature suite. A final common workflow is still required on the eventual integrated main head. The integration order is PR #21 after the P1 replay-authorization fix, PR #28 after rebase and all three P2 adapter fixes, plus the PR #21 retention/tombstone decision, PR #23 (which includes PR #20), then the PR #32 documentation and common-workflow update. Run the combined workflow and obtain Account 5's final verdict on that exact main head.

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
