# Release blockers and integrated-source register

**Status date:** December 21, 2026

**Release status: BLOCKED / NOT READY FOR JUDGE INSTALLATION.** Integrated source is on `main` at `0ff10f8e40983577faaabc104d51749fdb573457`. The source merge sequence is complete; hosted release verification is not. [The release ledger](RELEASE_LEDGER.md) is the authoritative record of exact source/merge SHAs, CI event types, review evidence and release-gate status. This file is the actionable blocker register.

## Integrated PR lineage

| PR | Scope | Source head | Merge commit |
|---|---|---|---|
| #21 | Resolver reservation, authorization and recovery | Backend source integrated through PR #21 | `2e88302f9914f92aebc6a78c8e63c08e34c96f29` |
| #28 | Jira adapter hardening and bounded API audit | `265e53e97afd612f7c3d3b96099cb5658dddb5e0` | `1010aa95d7beadd2e29c0cc17c52dfc21bdeb7c7` |
| #34 | Forge platform configuration and validation | `8c44ef2393f782d7ff38a704a6a437939435bea7` | `c2ca230100d20c3764d8c9af7702e07b717b85c5` |
| #32 | Consolidated app workflow and judge-readiness docs | `3cd8dda435a2161afcac68435930a52a16d045e7` | `7b9156636aed28bee00edcc57a5aef28c9db0d23` |
| #23 | Frontend approval and recovery result states | `a66aa5aca3c44b3502326bb37f415339f60e79d7` | `0ff10f8e40983577faaabc104d51749fdb573457` |

Current main: [`0ff10f8e40983577faaabc104d51749fdb573457`](https://github.com/sharanyasharma8/atlassian-codegeist-2026/commit/0ff10f8e40983577faaabc104d51749fdb573457).

## Exact-head review and CI evidence

Account 5 recorded **PASS — independent source/security review** on PR #23's exact frontend source head `a66aa5aca3c44b3502326bb37f415339f60e79d7` ([PR-head review](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/23#pullrequestreview-6443841173)) and separately recorded **SOURCE/SECURITY: PASS** on exact integrated main `0ff10f8e40983577faaabc104d51749fdb573457` ([main review](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/23#issuecomment-7918748593)). Neither review is deployment authorization or hosted-release acceptance.

| Run | Event/scope | SHA | Result | Qualification |
|---|---|---|---|---|
| [50830609951](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830609951) | Application PR check | `a66aa5aca3c44b3502326bb37f415339f60e79d7` | **176/176**, 0 failed, 0 skipped | Normal PR-event application/frontend checks. |
| [50831283165](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50831283165) | Manual `workflow_dispatch`, `validation_mode=integrated-release` | `a66aa5aca3c44b3502326bb37f415339f60e79d7` | **176/176**, 0 failed, 0 skipped | Strict PR-head gate passed: required-file preflight, manifest validation, JSX build, ESLint/no-undef, syntax checks and all eight test groups. |
| [50830610054](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830610054) | Forge platform validation | `a66aa5aca3c44b3502326bb37f415339f60e79d7` | **140/140**, 0 failed, 0 skipped | Structural manifest validation passed; authenticated Forge CLI lint was skipped. |
| [50841256170](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50841256170) | Post-merge Application push run | `0ff10f8e40983577faaabc104d51749fdb573457` | **176/176**, 0 failed, 0 skipped | Normal Application run on final main; strict-only preflight was not run. |

The PR-head strict result and the post-merge main result are separate. **There is no strict integrated-release result yet for final main `0ff10f8e40983577faaabc104d51749fdb573457`**, and a fresh strict dispatch is required after this documentation PR merges.

## Platform and storage implementation versus hosted verification

The integrated manifest contains the existing Forge app identity, Jira global page, `efo-approval` Custom Entity Store entity, `storage:app` scope, the `leaseExpiresAt` and `by-schema-status-completed-at` indexes, and the daily `approval-retention-daily` trigger. Structural validation and platform CI do not prove that those indexes are active or the trigger has run in an installed tenant.

Resolver and storage tests exercise mocked/in-memory storage contracts, conditional-claim logic, manager authorization, recovery and retention logic. They do not prove actual hosted Custom Entity Store transactions, persistence, concurrency behavior, index readiness or scheduled execution.

The storage design and required evidence are described in [APPROVAL_STORAGE.md](APPROVAL_STORAGE.md). Live acceptance scenarios and evidence boundaries are in [ACCEPTANCE_TESTS.md](ACCEPTANCE_TESTS.md).

## Remaining release blockers

All of these remain open until the relevant evidence is produced and recorded:

1. **Authenticated Forge CLI lint.** Run the credentialed Forge CLI lint using protected `FORGE_EMAIL` and `FORGE_API_TOKEN` secrets. Structural manifest validation is not a substitute.
2. **Final-main strict validation.** After this documentation PR merges, run `.github/workflows/app-module-tests.yml` on that exact main SHA with `validation_mode=integrated-release`. Record the exact SHA, run URL, eight-suite result and skips.
3. **Authorized non-production deployment.** Obtain explicit owner authorization and deploy the existing registered app only to the approved development Jira Cloud site.
4. **Custom Entity Store indexes.** Verify both `leaseExpiresAt` and `by-schema-status-completed-at` reach **ACTIVE** on the deployed app.
5. **Hosted storage and transactions.** Verify real persistence, `FAIL_IF_EXISTS`, conditional transactions, reservation-token protection, pagination and two-manager concurrency using an authorized hosted harness.
6. **Live two-manager Jira acceptance.** Use separate Manager A and Manager B accounts to test visible and redacted replays, approval authorization, issue creation, assignment, customer links, partial-write recovery and the no-duplicate-create guarantee.
7. **Scheduled retention execution.** Observe the actual scheduled trigger running against hosted rows and verify persisted five-field tombstone behavior.
8. **90-day retention-policy approval.** Obtain and record explicit project/data-owner approval. The policy is implemented and unit-tested, but approval is not recorded.
9. **Independent judge installation link.** Enable external Forge sharing and test the resulting installation link from an independent account.
10. **Public demo and Devpost submission.** Record the actual app operating in Jira in a public YouTube video shorter than five minutes; complete the required Devpost fields and confirm the submitted state.
11. **Manual app-launch verification.** After installation, open the Jira global page as a real user and retain evidence that the app loads and performs the approved workflow.

## Evidence rules

- A green PR or main CI run proves only the checks that ran for that exact commit and event.
- A strict PR-head workflow-dispatch pass is not a strict run on a later main SHA.
- Account 5's PASS applies to the exact PR #23 source head and separately to the exact integrated main SHA cited above. Neither review is a review of the updated PR #52 documentation head or a live tenant.
- Fixture output, unit tests, mocked Jira requests and in-memory storage are not hosted Jira or Custom Entity Store acceptance.
- Do not mark a blocker complete from a manifest declaration, expected workflow behavior or an unverified screenshot.
