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

The evidence below is separated by source and purpose. Test counts from different commits are not cumulative.

### Accepted main baseline

The accepted main commit is 0032b9b6a2bd5801e047a15c964c8cefe74dd6c5. Its application workflow passed **74/74 tests, 0 failed** in [run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752). This is the accepted main baseline. It does not include the open approval, adapter and frontend result changes.

### Independent feature branch results

- **PR #21 backend**, head ba022a557e3a947a53a2f13a774e2c7eaab0e404: **106/106 application tests** and **9/9 contract tests**, in [run 50776844402](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776844402) and [run 50776844434](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776844434). These are independent branch results. They do not cover the completed-approval replay authorization finding.
- **PR #28 Jira adapter**, head b540b9473f7715d7bec47665643f5571a37f1ec1: **115/115 application tests** and **9/9 contract tests**, in [run 50775506684](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50775506684) and [run 50775506760](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50775506760). Those results apply only to that head and its older PR #21 base dd9c1da4b70025c3725b1b478b58cb34e45d8a02. PR #28 is stale against current PR #21 head ba022a557e3a947a53a2f13a774e2c7eaab0e404 and must be rebased and retested.
- **PR #23 frontend**, head cc837c66c521cf660edffdcc63d7af2f5f0e1ea0: **106/106 application tests** and **9/9 contract tests**, in [run 50771301433](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771301433) and [run 50771301409](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771301409). PR #23 contains all seven commits from PR #20 and is the single frontend integration path. Do not integrate PR #20 separately.

These branch-specific results are independent. They must not be added together or described as a single application result.

### Temporary integrated QA candidate

Account 5's final independent QA verdict is **FAIL. Release is not approved.**

Temporary QA PR #36 assembled the following candidate and was closed without merging:

- Candidate commit: 407aab5e85d92404c98f6201872aa07f8748e541.
- Main base: 0032b9b6a2bd5801e047a15c964c8cefe74dd6c5.
- Backend snapshot: PR #21 at ba022a557e3a947a53a2f13a774e2c7eaab0e404.
- Jira adapter snapshot: PR #28 at b540b9473f7715d7bec47665643f5571a37f1ec1.
- Frontend snapshot: PR #23 at cc837c66c521cf660edffdcc63d7af2f5f0e1ea0, including PR #20.
- Documentation and CI snapshot: PR #32 at 2da3b767a7079ad7448746fc9ff8b9072fcc2e81.

The combined workflow [run 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876) passed **150/150 tests, 0 failed, 0 skipped**. JSX bundling, frontend ESLint, backend/shared syntax checks and the combined contract, engine, fixture, resolver, adapter and frontend test step all succeeded.

This 150-test result belongs only to the temporary integrated candidate. It is not the accepted-main baseline, not the sum of independent branch runs, and not a result on main or the current PR #32 head. Passing tests did not clear the security, adapter, retention or platform findings below.

### Current release findings

**P1 — completed-approval replay authorization.** The completed-record replay path can return a stored issue key, URL and assignment/link details to a second manager without checking target-issue visibility in that manager's current Jira permission context. Keep the shared site/project/cluster deduplication key, but re-authorize the target issue as the requesting user. On 403 or 404, return a redacted already-processed response with no issue-specific details. This requires a cross-manager regression and retest.

**P1 — Forge validation and live acceptance are unverified.** PR #34 is still draft at head 1d98df45137b1cb10fc8297d70edeb15e874b639, stacked on PR #21 head ba022a557e3a947a53a2f13a774e2c7eaab0e404. Its successful [platform workflow run 50778821692](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778821692) passed structural manifest validation and the application test step, but the authenticated Forge CLI lint step was **skipped** because FORGE_EMAIL and FORGE_API_TOKEN were not configured. Authenticated lint, deployment, independent Jira installation and live Jira acceptance remain unverified.

**P2 — Jira adapter and integration findings.** Account 5 identified duplicate Jira issue keys across paginated search pages, unnecessary descriptions in active-work queries, and a reverse directional-link retry being mistaken for the requested link. PR #28 also remains based on the obsolete PR #21 head and is not mergeable against the current backend. Rebase it onto the reviewed backend, preserve its five-file delta and actual-adapter resolver tests, fix the findings and rerun its application and contract workflows.

**P2 — completed approval retention.** Detailed completed records currently have no expiry or compaction. The proposed policy is to retain detailed saved intent and issue-specific fields for up to 90 days after completion, then compact the record to a durable deduplication tombstone containing the operation identity and terminal state. Keep the tombstone long enough to prevent any repeated Jira create, with no short TTL. The 90-day period and final tombstone lifetime require project and data-owner approval. This policy is proposed, not implemented.

### Consolidated CI and documentation path

PR #32 remains the preferred documentation and CI change. Its current head before this refresh is 65539e43dd6fd4e8e4aa71e04390a351673971179a. The consolidated application workflow retains Node.js 26, JSX bundling, ESLint 10.17.0, syntax checks and all three frontend regression files, in addition to the shared contract, engine, fixture, resolver and Jira adapter tests. It also retains README and docs path filters.

The PR #32 documentation-branch run [50778427705](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778427705) passed 74/74 tests. That docs-only checkout did not contain the frontend feature files, so the conditional frontend lint and tests were skipped there. The temporary candidate's 150/150 run confirms that the consolidated workflow executes the frontend lint and all three frontend tests when the integrated files are present. The duplicate contract and engine workflows were removed only after their test groups were retained in the consolidated workflow and the integrated candidate passed.

PR #22 remains open and superseded. Do not merge PR #22 as a separate copy. Close it only after PR #32 is accepted.

The project is **not judge-ready**. No production deployment, verified installation link, independent Jira installation, live Jira read/write acceptance or public demo video has been confirmed. The temporary QA candidate does not change that status.

## Testing

The accepted main baseline can be run with:

    node --test tests/contracts.test.mjs src/engine/analysis.test.mjs tests/fixtures.test.mjs src/resolvers/core.test.mjs src/jira/adapter-core.test.mjs

The complete local suite for the reviewed feature branches, once integrated, is:

    node --test tests/contracts.test.mjs src/engine/analysis.test.mjs tests/fixtures.test.mjs src/resolvers/core.test.mjs src/jira/adapter-core.test.mjs src/frontend/approval-validation.test.mjs src/frontend/approval-results.test.mjs src/frontend/execution-pack.test.mjs

The common `.github/workflows/app-module-tests.yml` workflow in PR #32 retains the PR #23 frontend checks and adds the README and docs path filters from the documentation work. It uses Node 26, bundle-checks the Forge UI JSX, runs ESLint 10.17.0 for undefined-variable checks when the frontend files are present, syntax-checks the three frontend helper modules, and conditionally includes all three frontend regression tests:

- `src/frontend/approval-validation.test.mjs`
- `src/frontend/approval-results.test.mjs`
- `src/frontend/execution-pack.test.mjs`

The same application workflow runs the shared contract, engine, fixture, resolver and Jira adapter tests. The three frontend regression files and ESLint step are conditional when their source and configuration are absent from a docs-only branch. They all executed successfully in the temporary integrated candidate's 150/150 run. A new final workflow is still required on the eventual integrated main head. The integration order is PR #21 after the P1 replay-authorization fix, PR #28 after rebase and all three P2 adapter fixes, plus the PR #21 retention/tombstone decision, PR #23 (which includes PR #20), then the PR #32 documentation and common-workflow update. Run the combined workflow and obtain Account 5's final verdict on that exact main head.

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
