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

These are branch-level results. They are not a combined candidate result and must not be added together.

- **PR #21 backend**, head `d5d529c7e231ae370d8d61675a953f3f9722a747`: **115/115 application** and **9/9 shared-contract tests**, [50792512683](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792512683) and [50792512665](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792512665). Account 5's independent resolver/security review is **PASS**, not final release sign-off. Immutable `originatingAccountId` protects no-issue-key reservations; existing issue details require an exact current-user visibility result; completed, pending/conflict, claim-loser and expired-reservation denial paths are covered.
- **PR #28 Jira adapter**, head `bc42fed71d628bdef9f5f7a191576f63b9219352`: **138/138 application** and **9/9 shared-contract tests**, [50796737682](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796737682) and [50796737571](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796737571). Account 5's independent review is **PASS**. It is rebased directly on the frozen backend and adds the real adapter-to-resolver 403 visibility-denial regression. Direct visibility API tests, duplicate-page conflict handling, active-work field minimization and asymmetric `Blocks` link direction/idempotency are covered. The five-file adapter scope is preserved.
- **PR #34 Forge platform**, head `9f61602b613515690944205d5fd533ebf602071d`: [platform run 50796467950](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796467950) passed `npm ci`, structural manifest validation and **115/115 application/manifest tests**, 0 failed and 0 skipped. Account 5's manifest/schema review is **PASS**. The registered App ID, Jira global page/resolver, required scopes, `originatingAccountId`, retention index, lease index, daily trigger, retention export and 900-second timeout are verified by the source validator. Authenticated Forge CLI lint was skipped because protected Forge credentials were unavailable. No deployment or live Forge storage behavior is claimed.
- **PR #23 frontend**, head `596f95f0e8dcab1f005152127724096b97d09bad`: **111/111 application** and **9/9 shared-contract tests**, [50796368064](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368064) and [50796368253](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368253). JSX bundling, ESLint/no-undef and frontend syntax checks passed. Account 5's current-head frontend privacy review is **PASS**. The keyless redaction result is sanitized before view-model construction. PR #23 remains draft.
- **PR #32 documentation and release CI**: the consolidated workflow now requires platform files and manifest validation in manual strict mode. The updated PR's normal pull-request development run is recorded separately below after it completes. A normal PR event does not execute the strict release preflight.

### Historical integrated QA verdict

Account 5's final verdict on temporary QA candidate `407aab5e85d92404c98f6201872aa07f8748e541` was **FAIL — release not approved**. Its [combined run 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876) passed **150/150 tests, 0 failed, 0 skipped**. The verdict applies only to that exact older candidate, which used earlier backend, adapter, frontend and documentation snapshots. PR #36 was closed unmerged. Preserve this historical verdict; it is not a verdict on the latest branch heads.

### Integrated release candidate

No current combined candidate has yet been assembled and independently reviewed. Account 5 must assemble the candidate from the reviewed backend, rebased adapter, platform and frontend heads, together with the consolidated workflow. Do not use the historical `407aab5` candidate or the later failed audit branch as a release candidate.

### Current release status

**FAIL / NOT READY.** Branch-level backend security, adapter integration, frontend privacy and platform manifest reviews are PASS. The component branches are still separate and no exact combined candidate has passed the strict workflow. Authenticated Forge CLI lint, deployment, real Custom Entity Store persistence/index activation, external sharing, independent Jira installation, live Jira acceptance, verified judge installation link and public demo remain outstanding.

## Testing

The consolidated `.github/workflows/app-module-tests.yml` workflow supports normal development checks and a manual strict release mode. The path filters cover `manifest.yml`, package files, both Forge workflows, `src/index.js`, `scripts/**`, all application source trees, tests, fixtures, `README.md` and `docs/**`.

Ordinary development mode keeps optional source suites conditional. The manual `workflow_dispatch` input `validation_mode=integrated-release` fails preflight when any required frontend, backend or platform file is absent. It then runs, in order:

The normal development-mode PR check on PR #32 head `d558d4b5251c365e1faf6e7ef0661741716974eb` passed **74/74 tests, 0 failed** in [run 50800534288](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50800534288). The strict preflight and platform validation steps were skipped because this was a pull-request event. The frontend entry point and ESLint configuration were absent, so JSX bundling and ESLint also skipped. The five existing contract, engine, fixture, resolver and adapter groups ran. This is a development-mode docs/workflow check, not integrated validation.

1. `npm ci`.
2. `npm run validate:manifest`.
3. `node --test scripts/validate-forge-manifest.test.mjs`.
4. The JSX bundle build and mandatory ESLint/no-undef check, plus frontend, shared and backend syntax checks.
5. The eight mandatory Node test groups: contracts, engine, fixtures, resolver, Jira adapter, frontend approval validation, frontend approval results and frontend execution pack.

The manifest validator checks the registered App ID, Jira global page and resolver mapping, required permission scopes, `efo-approval` entity attributes including `originatingAccountId`, `leaseExpiresAt` and the composite retention index, daily retention trigger, function export and timeout. The dedicated manifest test also guards the origin-account schema contract.

Strict mode has not yet been run on a combined candidate. After Account 5 assembles the candidate, run the workflow manually against that exact candidate ref and record its source SHA, run URL, test count and skipped steps. Branch-level CI and manifest validation do not replace this integrated run or live Forge/Jira acceptance.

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
