# Blocked work register

**Status date:** December 20, 2026

This register separates work that can proceed in GitHub from work that needs the original Forge app scaffold, Atlassian authorization, a Jira test site, or external submission materials.

## Work completed without Atlassian authorization

- Backend approval reservation, saved-intent conflict detection, stage recovery, and retry-safe creation state are implemented in PR #21.
- The frontend approval validation, duplicate-click protection, result mapping, manual-reconciliation rendering, and execution-pack attribution regression are implemented in PRs #20 and #23.
- The clean Account 2 Jira adapter delta and request-count audit are in PR #28, stacked on PR #21.
- The judge and acceptance documentation is maintained in PR #22.
- CI has passed on the current feature heads:
  - PR #20 application workflow: 77/77.
  - PR #21 application workflow: 99/99; shared contracts: 9/9.
  - PR #23 application workflow: 99/99; shared contracts: 9/9.
  - PR #28 exact head (verified through temporary CI-only PR #29): application workflow 101/101; shared contracts 9/9.
- PR #24 is superseded and closed. Temporary CI-only PR #29 is closed without merging. Neither was merged.

These branch-specific test counts must not be added together. A final integrated workflow on `main` is still required after the dependency PRs are integrated.

## Blocked by Atlassian connector authorization

The ChatGPT Atlassian connector is currently not installed/authorized. The Atlassian login flow was reached, but the authorization step did not complete. The connection check reports `not_installed`.

Until a working connection is available, this session cannot independently inspect the Codegeist Developer Space or retrieve connected Atlassian workspace metadata through the connector.

This is separate from GitHub access. GitHub repository operations, source changes, pull requests, CI and documentation work are functioning.

## Blocked by the original local Forge scaffold

The Forge app is reported to have been generated/registered in the Codegeist 2026 Developer Space, but the source directory created by the original local `forge create` command is not present in this repository or accessible workspace. Developer Space app management does not provide that local source directory.

Required from the original scaffold, without regenerating it:

- The existing root `manifest.yml`, including its real `app.id`, modules, runtime and permissions.
- The original `package.json` and package lockfile with the dependency versions selected for that app.
- Any project-specific Forge source/configuration files needed to integrate the current resolver and UI.

The repository currently has no root `manifest.yml` or `package.json` on `main`.

**Do not run `forge create` or `forge register`. Do not invent an app ID, overwrite the original manifest, or replace the scaffold with a guessed configuration.** The original scaffold directory or those source files must be made available first. Do not include local authentication state or secrets (for example the CLI-managed `.forge` directory) when sharing the scaffold.

A successful Atlassian workspace connector authorization would not by itself reveal the machine-local directory created by the Forge CLI. The original scaffold files still need to be supplied from that machine/workspace.

## Blocked Forge deployment and live Jira acceptance

These checks depend on the original scaffold and appropriate Forge CLI/app access:

1. Validate the real manifest and dependencies with Forge CLI.
2. Confirm the `efo-approval` Custom Entity Store declaration matches the resolver and includes the required `storage:app` scope.
3. Deploy the existing app to a non-production Forge environment and install it on a Jira Cloud test site.
4. Verify actual Custom Entity Store entity registration, conditional transactions, reservation leases and token-guarded updates.
5. Verify live Jira project/issue reads and the manager-approved create, assignment and customer-link writes with the site's real scopes and permissions.
6. Test recovery against real Jira behavior, including delayed marker visibility and duplicate-marker reconciliation.

No deployment, app installation or live Jira write is claimed.

## Blocked live performance verification

`docs/JIRA_API_PERFORMANCE_AUDIT.md` records bounded request-count estimates, not observed latency. Live Forge invocation timings and Jira tenant traces are unavailable. Measure the dashboard and approval paths on the installed test app before claiming that worst-case operations fit Forge's invocation time limit.

## Separate Codegeist submission blockers

These are not caused solely by ChatGPT's Atlassian connector, but they remain open readiness items:

- A judge installation link has not been produced or verified.
- The required public YouTube demonstration video (under five minutes) is not available.
- The live Jira acceptance path and judge test environment are not verified.
- The Devpost submission state, final project-description field, category selection and any bonus-prize write-up have not been verified.

The submission checklist records the published deadline and requirements. Do not mark the project ready for judging until installation and the demonstrated workflow work in a test Jira site.

## Integration order after access is restored

1. Integrate the original Forge scaffold without changing its app identity.
2. Merge/review PR #20 and PR #21 into `main` according to the team's normal review process.
3. Rebase PR #28 onto the updated `main`, confirm its diff remains exactly the four Account 2 Jira adapter/documentation files, and rerun CI.
4. Rebase PR #23 onto the integrated backend/adapter `main`, rerun the full frontend/application workflow, then request review.
5. Run the integrated workflow on `main`, then perform Forge deployment, Jira test-site acceptance and live performance checks.
6. Complete the judge installation link, public demo and Devpost submission fields.

No pull request is merged automatically by this register.
