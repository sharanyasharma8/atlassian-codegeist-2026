# Blocked work register

**Status date:** December 20, 2026

This register tracks the remaining source integration, live verification, performance and submission work. Repository implementation, documentation and CI review can proceed independently of these items.

## Completed repository work

- Backend approval reservation, saved-intent conflict detection, stage recovery and retry-safe creation state are implemented in PR #21.
- Frontend approval validation and duplicate-click protection are implemented in PR #20.
- Approval-result mapping, reconciliation rendering and execution-pack owner-attribution regression tests are implemented in PR #23.
- Jira adapter hardening and the bounded request-count audit are in PR #28, stacked on PR #21. PR #28 supersedes PR #24.
- Judge setup, acceptance and submission documentation is maintained in PR #22.
- Current branch CI results:
  - PR #20 application tests: 77/77.
  - PR #21 application tests: 99/99; shared contract tests: 9/9.
  - PR #23 latest head `0f0df2e`: application workflow failed at frontend ESLint because `setApprovalResult` and `setLastApprovalPayload` are undefined; shared contract tests passed 9/9. The previous head passed 102/102 application tests, but that result does not verify the latest head.
  - PR #28 current head: application tests passed 103/103; shared contract tests passed 9/9.

These branch-specific test counts must not be added together. The accepted main baseline remains 74 passing tests until the final integrated workflow passes on main.

## Original Forge scaffold required

The Forge app is registered and managed through the Codegeist 2026 developer space. The original Forge CLI scaffold is a local project and its source directory is not present in this repository. The generated app identity and source configuration must be recovered from that original project before deployment.

Required from the original scaffold, without regenerating it:

- The existing root `manifest.yml`, including its real `app.id`, modules, runtime and permissions.
- The original `package.json` and package lockfile with the dependency versions selected for that app.
- Any project-specific Forge source and configuration files needed to integrate the current resolver and UI.

The repository currently has no verified root `manifest.yml`, `package.json` or lockfile integrated with the current source.

**Do not run `forge create` or `forge register`. Do not invent an app ID, overwrite the original manifest, or replace the scaffold with guessed configuration.** The original scaffold directory or those source files must be made available first. Do not include local authentication state or secrets, such as the CLI-managed `.forge` directory, when sharing the scaffold.

## Forge deployment and live Jira acceptance

These checks depend on the original scaffold and appropriate Forge CLI/app access:

1. Validate the real manifest and dependencies with Forge CLI.
2. Confirm the `efo-approval` Custom Entity Store declaration matches the resolver and includes the required `storage:app` scope.
3. Deploy the existing app to a non-production Forge environment and install it on a Jira Cloud test site.
4. Verify actual Custom Entity Store entity registration, conditional transactions, reservation leases and token-guarded updates.
5. Verify live Jira project and issue reads, then manager-approved create, assignment and customer-link writes with the site's real scopes and permissions.
6. Test recovery against real Jira behavior, including delayed marker visibility and duplicate-marker reconciliation.

No deployment, app installation or live Jira write is claimed.

## Live performance verification

`docs/JIRA_API_PERFORMANCE_AUDIT.md` records bounded request-count estimates, not observed latency. Live Forge invocation timings and Jira tenant traces are unavailable. Measure the dashboard and approval paths on the installed test app before claiming that worst-case operations fit Forge's invocation time limit.

## Codegeist submission requirements

The remaining submission work is independent of the repository CI results:

- A judge installation link has not been produced or verified.
- The required public YouTube demonstration video, under five minutes, is not available.
- The live Jira acceptance path and judge test environment are not verified.
- The final Devpost project description, category selection, any bonus-prize write-up and submission completion have not been verified.

The submission checklist records the published deadline and requirements. Do not mark the project ready for judging until installation and the demonstrated workflow work in a test Jira site.

## Integration order

1. Review and integrate PR #20 and PR #21 into `main` according to the normal review process.
2. Rebase PR #28 onto the updated `main`, confirm its diff contains exactly the four Account 2 Jira adapter/documentation files, and rerun CI.
3. Rebase PR #23 onto the integrated backend and adapter `main`. Confirm the full application workflow includes backend, adapter, frontend validation, approval-result and execution-pack tests, then rerun CI.
4. After PRs #20, #21, #28 and #23 are integrated, rebase the documentation branch onto the latest `main`. Keep the accepted-main baseline at 74 until the integrated application workflow passes on `main`.
5. Perform Forge deployment, Jira test-site acceptance and live performance checks.
6. Complete the judge installation link, public demo and Devpost submission fields.

Do not remove test coverage during workflow consolidation. Keep the integrated checks in `.github/workflows/app-module-tests.yml`. No pull request is merged automatically by this register.
