# Engineering Flow Orchestrator

Engineering Flow Orchestrator is a manager-facing Atlassian Forge app in development. It connects recurring customer-facing problems with engineering work and helps managers decide which uncovered problems should become new engineering issues.

The analysis groups similar customer issues, checks actual Jira links, identifies possible text matches and reviews historical assignee changes alongside current assigned-work indicators. For an uncovered cluster, the app recommends one primary owner. The manager can change that owner and explicitly approve one engineering issue for the cluster.

## Workflow

1. Select customer-facing and engineering projects and an analysis period.
2. Retrieve issues visible to the current Jira user.
3. Group similar customer reports and show the evidence behind each cluster.
4. Separate recorded Jira relationships from text-based possible matches.
5. Identify clusters with no qualifying engineering match in the selected data.
6. Review assignment history and current unresolved and overdue work counts.
7. Review or change the recommended owner.
8. Preview the issue and its execution pack.
9. Explicitly approve issue creation, assignment and customer issue links.

A Jira link proves that a relationship is recorded. It does not prove resolution. A text match is a candidate, not a confirmed relationship. Assignment history is evidence of previous involvement, not expertise. Assigned-work counts are not measures of capacity or availability.

## Project status

The latest accepted source baseline is commit 0032b9b, which includes PR #25. The integrated Node 26 application workflow passed **74 tests, 74 passed and 0 failed**. The run also completed the frontend JSX bundle check and backend syntax checks. See [the verified workflow run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752).

This is the current accepted-main baseline. It includes the independent-ground-truth fixture analysis added by PR #25. It is not a combined count for the remaining changes under review. Record a new final count only from a successful workflow run on main after those changes have been integrated.

A Forge app is registered and managed through the Codegeist 2026 developer space. The original Forge CLI scaffold is a local project, and its source directory is not available in this repository. No verified root manifest.yml, package.json and lockfile are integrated with the current source. Forge lint, deployment, installation and live Jira-site acceptance have not been verified. This is a repository integration and verification gap, not a claim that no app has been registered. Preserve the existing app ID and scaffold. Do not create another app or treat CI results as evidence of a deployed app.

## Testing

There are three separate levels of verification.

### Fixture testing

Synthetic Jira-shaped records live under fixtures/. The expected labels are kept separate from the records used by the analysis. Fixture tests check data integrity, ground-truth separation and relationships between the synthetic records. They do not connect to Jira.

### Unit and CI testing

The local Node test command for the accepted main baseline is:

    node --test tests/contracts.test.mjs src/engine/analysis.test.mjs tests/fixtures.test.mjs src/resolvers/core.test.mjs src/jira/adapter-core.test.mjs

After PRs #20, #21, #23 and #28 are integrated, run the complete suite including frontend regression tests with:

    node --test tests/contracts.test.mjs src/engine/analysis.test.mjs tests/fixtures.test.mjs src/resolvers/core.test.mjs src/jira/adapter-core.test.mjs src/frontend/approval-validation.test.mjs src/frontend/approval-results.test.mjs src/frontend/execution-pack.test.mjs

PR #20 adds frontend approval validation and its regression tests. PR #21 adds approval reservation, intent-conflict handling and recovery. PR #23 adds approval-result rendering, reconciliation states and execution-pack owner-attribution regression tests. PR #28 extends Jira adapter handling and tests for duplicate markers and uncertain create outcomes, and includes a request-count audit. PR #25 has merged to main and strengthens fixture testing by running the analysis entry point against independent ground truth. The full command above is for the integrated state after PRs #20, #21, #23 and #28 are present; the fixture-ground-truth check from PR #25 is already included in main.

The sole integrated workflow is .github/workflows/app-module-tests.yml. It uses Node 26, checks frontend and backend syntax, bundle-checks the frontend JSX, and runs the shared contract, engine, fixture, resolver and Jira adapter tests. This branch removes the older contract-tests.yml and engine-tests.yml workflows because they reran test files already covered by the integrated workflow. The current PR #23 workflow extends the same application workflow with frontend validation, approval-result and execution-pack regression tests. These changes become part of the accepted main baseline only after the feature branches are integrated. Keep all module checks in this workflow rather than creating parallel workflows.

The accepted main baseline remains 74 tests passed and 0 failed on commit 0032b9b. PR #20 application tests passed 77/77 (run 50645900171). PR #21 application tests passed 99/99 and shared contract tests passed 9/9 (runs 50661160915 and 50661160919). PR #28's current head passed 103/103 application tests and 9/9 shared contract tests (runs 50663324802 and 50663324689); PR #28 supersedes PR #24. PR #23's latest head is 0f0df2eae0a9451902e5cd0ab0cb140d9660388c. Its shared contract workflow passed 9/9 (run 50663729213), but its application workflow failed in frontend ESLint (run 50663729133) because `setApprovalResult` and `setLastApprovalPayload` are undefined. The previous PR #23 head passed 102/102 application tests and 9/9 contract tests, but that result does not verify the latest head. These branch results must not be added together. The accepted-main count remains 74 until the final integrated workflow passes on main.

### Live Forge and Jira acceptance

Live acceptance requires a registered Forge app, a valid manifest and package lock, a deployed environment, an installed Jira Cloud test site and test data created in that site. It must verify real Jira reads and permissions, approval reservation storage, issue creation, assignment, issue linking and recovery after partial or ambiguous writes.

None of those live installation or Jira write checks has been verified yet. Repository fixtures and unit tests are not substitutes for them. See [the acceptance plan](docs/ACCEPTANCE_TESTS.md), [approval storage](docs/APPROVAL_STORAGE.md) and [judge setup](docs/JUDGE_SETUP.md).

## Architecture and evidence

The frontend invokes the shared resolver. Jira REST operations execute in the current user's permission context. The analysis engine uses the same normalization, clustering, matching and recommendation functions for fixture records and normalized Jira records.

The implementation contract is in [docs/IMPLEMENTATION_CONTRACT.md](docs/IMPLEMENTATION_CONTRACT.md). The data flow and evidence rules are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

The approval reservation model and its Forge storage configuration are documented in [the approval reservation design](docs/APPROVAL_STORAGE.md). The remaining implementation and regression work is under review in PRs #20, #21, #23 and #28. PR #25 has merged to main. PR #20 covers frontend approval validation and duplicate-click protection. PR #21 covers approval reservation, intent conflicts, recovery and the one-cluster invocation limit. PR #23 covers approval-result, conflict, reconciliation and execution-pack rendering. PR #28 extends adapter handling for duplicate and uncertain Jira creates and records a request-count audit. PR #25 checks fixture-driven analysis against independent ground truth. These branches are not yet part of the accepted main baseline. Treat their combined behavior as integrated only after the changes are in main and the integrated workflow passes. Live Forge storage behavior still requires a test-site acceptance run.

## Synthetic data

The fixtures include recurring export timeout, inventory synchronization, delayed login-code, payment retry and billing webhook reports, along with confirmed relationships, possible text matches, no-match controls, historical assignment events and current assigned-work examples.

The fixture ground truth is for evaluation only. It must not be loaded as application results. Synthetic repository records do not automatically seed a Jira site.

## Judge materials

- [Codegeist submission checklist](docs/SUBMISSION_CHECKLIST.md)
- [Judge setup](docs/JUDGE_SETUP.md)
- [Live acceptance plan](docs/ACCEPTANCE_TESTS.md)
- [Acceptance checklist](tests/ACCEPTANCE.md)
- [Demo storyboard](docs/DEMO_STORYBOARD.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Implementation contract](docs/IMPLEMENTATION_CONTRACT.md)

A judge installation link, prepared Jira test site and public demo video can be added only after they exist and have been verified.
