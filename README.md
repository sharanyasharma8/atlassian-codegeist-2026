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

The accepted main commit is 0032b9b6a2bd5801e047a15c964c8cefe74dd6c5. Its application workflow passed **74/74 tests, 0 failed** in [run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752). This is the accepted-main baseline only.

### Current independent feature branch results

- **PR #21 backend**, head e473f9093499dc9fbf11b01abafcbe17e32b090b: **109/109 application** and **9/9 contract tests**, [runs 50788784450](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788784450) and [50788784443](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788784443). Completed-replay visibility preflight and 90-day detail-retention/tombstone implementation pass these branch tests. Account 5 has not issued a fresh independent verdict. The agreed adapter method remains absent from PR #28. A newly identified pre-creation reservation privacy scenario, where no issue key exists to authorize, is under investigation and awaits reproduction/correction by Account 2.
- **PR #28 adapter**, head d5bcc289d2480d2fd789bd565203023e29c8185c: **118/118 application** and **9/9 contract tests**, [runs 50787139936](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787139936) and [50787140321](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787140321). The deduplication and active-work field-minimization implementation is present, and link matching compares endpoint orientation. Account 5 found the required overlapping duplicate-page tests and active-work request-field assertion missing. The reverse-direction test uses symmetric Relates, so it does not prove behavior for an asymmetric link type such as Blocks. These are implementation-present, QA-coverage-incomplete findings. The agreed checkEngineeringIssueVisibility({ issueKey }) method and its 200/403/404/error tests are also absent. PR #28 remains based on obsolete PR #21 head dd9c1da4b70025c3725b1b478b58cb34e45d8a02, while current PR #21 is e473f9093499dc9fbf11b01abafcbe17e32b090b; GitHub reports it unmergeable, 6 commits ahead and 5 behind.
- **PR #23 frontend**, head b420d590279d9f5d9e8b23a63b02530491577fac: **110/110 application** and **9/9 contract tests**, [runs 50788489433](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788489433) and [50788489487](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788489487). JSX bundling, frontend ESLint and the three frontend regression suites passed. PR #23 includes all seven PR #20 commits and remains draft. Its redacted-result UI does not replace the backend adapter visibility check.

These branch-local results are independent. Do not add them together or present them as an integrated result.

### Temporary integrated QA candidate

Account 5's final independent verdict on temporary QA PR #36 is **FAIL — release is not approved**.

The exact candidate was 407aab5e85d92404c98f6201872aa07f8748e541, based on main 0032b9b6a2bd5801e047a15c964c8cefe74dd6c5. It combined older snapshots of PR #21 (ba022a557e3a947a53a2f13a774e2c7eaab0e404), PR #28 (b540b9473f7715d7bec47665643f5571a37f1ec1), PR #23 (cc837c66c521cf660edffdcc63d7af2f5f0e1ea0, including PR #20) and PR #32 (2da3b767a7079ad7448746fc9ff8b9072fcc2e81).

[Combined workflow run 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876) passed **150/150 tests, 0 failed, 0 skipped**. JSX bundling, frontend ESLint, syntax checks and the combined contract, engine, fixture, resolver, adapter and frontend test groups succeeded. PR #36 was closed unmerged.

This result applies only to that exact temporary candidate. It is not the accepted-main 74-test baseline, not the sum of separate branch results, and not a result on main or the current branch heads. It predates the latest PR #21 visibility/retention work and the newer PR #28 and PR #23 changes. Passing tests did not clear the security or adapter findings.

### Current release findings and platform status

**P1 — completed-approval and pre-creation reservation privacy.** PR #21 contains resolver-side visibility checks for saved operations with an issue key and passes its 109/109 branch suite. Account 5 has not issued a fresh independent verdict. The matching adapter method is absent from PR #28, so real current-user Jira authorization is not verified end-to-end. A newly identified pre-creation reservation path has no issue key to authorize and may still expose reservation or intent metadata. This scenario is under investigation pending reproduction and correction by Account 2. The backend security gate is not independently cleared.

**P1 — authenticated Forge and live acceptance.** PR #34 remains draft at head 3e1b5aad4fd786bed34330de29ac5af07e417358, based on old PR #21 head ba022a557e3a947a53a2f13a774e2c7eaab0e404. Its successful [platform run 50786240549](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50786240549) passed structural manifest validation and 105/105 application tests, but authenticated Forge CLI lint and enforcement were skipped because FORGE_EMAIL and FORGE_API_TOKEN were unavailable. No authenticated lint, deployment, independent Jira installation or live Jira acceptance is verified.

**P2 — adapter QA coverage.** PR #28 contains deduplication/conflict handling, active-work field minimization and endpoint-orientation implementation. The required duplicate-page test and active-work fields request assertion are missing. Its reverse-direction test uses symmetric Relates rather than an asymmetric type. These findings remain implementation present, QA coverage incomplete. The agreed visibility adapter method is also missing.

**P2 — completed approval retention.** PR #21 implements 90-day detail retention and durable schema-version-3 tombstone compaction with a passing branch test. Account 5's fresh verdict, project/data-owner approval and live Custom Entity Store/scheduled-trigger verification remain outstanding.

**P2 — stale dependencies.** PR #28 is based on old PR #21 head dd9c1da4b70025c3725b1b478b58cb34e45d8a02; PR #34 is based on ba022a557e3a947a53a2f13a774e2c7eaab0e404. Both must be rebased and retested against the reviewed backend before integration.

PR #22 is superseded by PR #32 and must not be merged as a separate copy. The project remains **FAIL / NOT READY**. No production deployment, verified installation link, live Jira acceptance or public demo video is confirmed.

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
