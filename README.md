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

Test results below are attached to their exact commit and workflow. They are independent records, not a cumulative test count.

### Accepted main baseline

The accepted main commit is `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`. Its application workflow passed **74/74 tests, 0 failed** in [run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752). This remains the accepted main baseline; it does not contain the complete approval, adapter and frontend changes.

### Independent feature branch results

- **PR #21 backend**, head `ba022a557e3a947a53a2f13a774e2c7eaab0e404`: **106/106 application tests** and **9/9 contract tests**, [runs 50776844402](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776844402) and [50776844434](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776844434). The completed-approval replay P1 remains: the resolver still returns stored issue details without re-authorizing target-issue visibility for the current manager. The retention finding also remains.
- **PR #28 Jira adapter**, latest head `d5bcc289d2480d2fd789bd565203023e29c8185c`: **118/118 application tests** and **9/9 contract tests**, [runs 50787139936](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787139936) and [50787140321](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787140321). The later adapter update includes cross-page issue-key deduplication, fail-closed handling for conflicting duplicate records, an active-work field list without descriptions, and exact directional-link matching. Current regression coverage includes duplicate-page handling, conflicting duplicates, an active-work field request assertion, and reverse-direction link retry. These changes post-date the temporary QA candidate and still need Account 5 review on the rebased branch. PR #28 remains based on obsolete PR #21 head `dd9c1da4b70025c3725b1b478b58cb34e45d8a02`; current PR #21 is `ba022a557e3a947a53a2f13a774e2c7eaab0e404`. GitHub reports PR #28 as not mergeable until it is rebased and retested.
- **PR #23 frontend**, latest head `b420d590279d9f5d9e8b23a63b02530491577fac`: **110/110 application tests** and **9/9 contract tests**, [runs 50788489433](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788489433) and [50788489487](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788489487). JSX bundling, frontend ESLint and the three frontend regression suites passed. An earlier intermediate head had a duplicate declaration that broke JSX bundling; the latest head builds and passes. PR #23 contains all seven PR #20 commits and is the single frontend integration path. Its redacted-result UI does not replace the missing backend permission check.

These independent branch results must not be added together or represented as the final integrated result.

### Temporary integrated QA candidate

Account 5's final independent verdict on temporary QA PR #36 is **FAIL — release is not approved**.

The exact candidate was commit `407aab5e85d92404c98f6201872aa07f8748e541`, based on main commit `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`. It combined PR #21 head `ba022a557e3a947a53a2f13a774e2c7eaab0e404`, PR #28 adapter head `b540b9473f7715d7bec47665643f5571a37f1ec1`, PR #23 frontend head `cc837c66c521cf660edffdcc63d7af2f5f0e1ea0` (including PR #20), and a PR #32 docs/CI snapshot at `2da3b767a7079ad7448746fc9ff8b9072fcc2e81`.

The combined workflow [run 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876) passed **150/150 tests, 0 failed, 0 skipped**. JSX bundling, frontend ESLint, syntax checks and the combined contract, engine, fixture, resolver, adapter and frontend tests succeeded. Temporary PR #36 was closed unmerged.

This 150-test result applies only to that exact temporary candidate. It is not the accepted-main baseline, not a sum of branch counts, and not a result on main or the current PR #32 head. It used the older PR #28 adapter snapshot `b540b947...`, so it did not exercise the subsequent PR #28 changes at `d5bcc289...`. Passing tests did not clear the security, adapter, retention or platform findings. The newer PR #28 adapter tests require independent QA re-review.

### Current release findings and platform status

**P1 — completed-approval replay authorization.** A second manager can receive a saved issue key, URL and assignment/link details without a target-issue read in that manager's current Jira context. Preserve the site/project/cluster duplicate reservation, re-authorize the target issue as the requesting manager, redact all issue-specific fields on 403/404 and fail closed on inconclusive errors. PR #23 now renders a minimal redacted response safely, but PR #21 has not implemented the backend visibility check.

**P1 — authenticated Forge and live acceptance.** PR #34 is still draft at head `3e1b5aad4fd786bed34330de29ac5af07e417358`, based on PR #21 head `ba022a557e3a947a53a2f13a774e2c7eaab0e404`. Its successful [platform workflow run 50786240549](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50786240549) passed structural manifest validation and **105/105 application tests**. Both authenticated Forge CLI validation and the enforcement step were **skipped** because `FORGE_EMAIL` and `FORGE_API_TOKEN` were not configured. Authenticated lint, deployment, independent Jira installation and live Jira acceptance remain unverified.

**P2 — completed approval retention.** Detailed completed records remain stored indefinitely. The proposed policy is 90 days for detailed fields after completion, followed by compaction to a durable deduplication tombstone containing the operation identity and terminal state. The 90-day period and tombstone lifetime require project and data-owner approval. This policy is not implemented.

**P2 — PR #28 dependency.** The latest adapter head contains implementation changes and regression coverage for the three adapter findings, but its base is still the obsolete PR #21 head and it is not mergeable. Rebase it onto the reviewed backend and rerun both workflows before integration. Account 5 has not yet issued a new verdict on that head.

### Consolidated CI and documentation path

PR #32 remains the preferred documentation and consolidated application workflow. Current PR #32 head is `6544483e992b4494ef96f073fe9d3e9a8be91b6b`. Its docs-only workflow [run 50787121286](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787121286) passed **74/74 tests, 0 failed, 0 skipped**. The checkout does not include frontend source/configuration, so conditional frontend ESLint and frontend test inclusions were not executed by this docs-only run. The workflow still contains JSX bundling, ESLint and all three frontend regression test files; the temporary candidate run confirmed those checks execute successfully when the files are present.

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

The same application workflow runs the shared contract, engine, fixture, resolver and Jira adapter tests. The three frontend regression files and ESLint step are conditional when their source and configuration are absent from a docs-only branch. They all executed successfully in the temporary integrated candidate's 150/150 run. The current PR #28 and PR #23 feature branch runs also provide their own independent evidence. A final common workflow is still required on the eventual integrated main head. The integration order is PR #21 after the P1 replay-authorization fix, PR #28 after rebase and all three P2 adapter fixes, plus the PR #21 retention/tombstone decision, PR #23 (which includes PR #20), then the PR #32 documentation and common-workflow update. Run the combined workflow and obtain Account 5's final verdict on that exact main head.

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
