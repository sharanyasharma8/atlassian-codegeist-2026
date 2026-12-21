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

The accepted main baseline is commit `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`. Its integrated Node 26 application workflow passed **74 tests, 74 passed and 0 failed** in [run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752). That baseline includes PR #25's fixture analysis against independent ground truth.

The current feature branches have separate CI evidence:

- PR #21 approval backend head `ba022a557e3a947a53a2f13a774e2c7eaab0e404`: **106/106** application tests and **9/9** contract tests, [runs 50776844402](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776844402) and [50776844434](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776844434). Account 5 has identified an unresolved P1 completed-approval replay authorization issue on this code head.
- PR #28 Jira adapter head `b540b9473f7715d7bec47665643f5571a37f1ec1`: **115/115** application tests and **9/9** contract tests, [runs 50775506684](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50775506684) and [50775506760](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50775506760). These are valid for that exact head, whose recorded base is the older PR #21 head `dd9c1da4b70025c3725b1b478b58cb34e45d8a02`. PR #21 has since advanced to `ba022a557e3a947a53a2f13a774e2c7eaab0e404`; GitHub now reports PR #28 as dirty, with two commits ahead and one behind the current backend. Its five-file delta remains intact, but it needs another rebase and rerun. Account 5 has identified three P2 adapter findings on this code head: duplicate issue keys across pages, unused descriptions in active-work retrieval and reverse directional links accepted as already linked.
- PR #23 frontend approval and result/recovery UI head `cc837c66c521cf660edffdcc63d7af2f5f0e1ea0`: **106/106** application tests and **9/9** contract tests, [runs 50771301433](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771301433) and [50771301409](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771301409). PR #23 contains all seven commits from PR #20. It is the single frontend integration path; do not integrate PR #20 separately. PR #23 remains draft and needs rebasing after backend and adapter integration.

These are independent branch results, not one integrated total. PR #32 common-workflow run [50776662993](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776662993) on source head `38b1205196293a8e4e70c5e6088a7f53c3d411fd` passed **74/74 tests, 0 failed**. It validated the common workflow against the accepted-main source baseline. The frontend lint and regression tests were present but conditionally skipped because their feature files were not on that main-based documentation checkout. It is not combined application CI.

Account 5 has now supplied source-review findings but has not issued a final QA approval verdict. The findings include one P1 security issue, three P2 adapter issues and one P2 completed-record retention issue. All branch counts remain separate; there is no final combined workflow result on main.

The team reports that the Forge app is registered in the Codegeist developer space. The original generated Forge CLI scaffold, verified root `manifest.yml`, `package.json` and package lockfile are not integrated in this repository. Production deployment, external sharing, judge installation, live Jira reads and live Jira writes have not been verified. Account 5's final QA verdict for the integrated candidate is also outstanding. Do not create a replacement app or invent an app ID.

## Testing

The accepted main baseline can be run with:

    node --test tests/contracts.test.mjs src/engine/analysis.test.mjs tests/fixtures.test.mjs src/resolvers/core.test.mjs src/jira/adapter-core.test.mjs

The complete local suite for the reviewed feature branches, once integrated, is:

    node --test tests/contracts.test.mjs src/engine/analysis.test.mjs tests/fixtures.test.mjs src/resolvers/core.test.mjs src/jira/adapter-core.test.mjs src/frontend/approval-validation.test.mjs src/frontend/approval-results.test.mjs src/frontend/execution-pack.test.mjs

The common `.github/workflows/app-module-tests.yml` workflow in PR #32 retains the PR #23 frontend checks and adds the README and docs path filters from the documentation work. It uses Node 26, bundle-checks the Forge UI JSX, runs ESLint 10.17.0 for undefined-variable checks when the frontend files are present, syntax-checks the three frontend helper modules, and conditionally includes all three frontend regression tests:

- `src/frontend/approval-validation.test.mjs`
- `src/frontend/approval-results.test.mjs`
- `src/frontend/execution-pack.test.mjs`

The same application workflow runs the shared contract, engine, fixture, resolver and Jira adapter tests. The three frontend tests and ESLint step are conditional until their source and configuration files are present on the branch. After integration, the complete workflow must be rerun on main. The integration order is PR #21 after the P1 replay-authorization fix, PR #28 after rebase and all three P2 adapter fixes, plus the PR #21 retention/tombstone decision, PR #23 (which includes PR #20), then the PR #32 documentation and common-workflow update. Run the combined workflow and obtain Account 5's final verdict on that exact main head.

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
