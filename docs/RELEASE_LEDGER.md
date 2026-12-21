# Release ledger

**Status date:** December 21, 2026  
**Overall release state:** **BLOCKED / NOT READY FOR JUDGE INSTALLATION**

This is the authoritative release evidence ledger for the integrated Forge Jira app. It records source integration, CI events, independent source reviews and the remaining hosted/release gates. A PASS is limited to the exact SHA, workflow and activity stated; it does not imply production readiness or live Jira acceptance.

## 1. Integrated source lineage

PRs #21, #28, #34, #32 and #23 are merged into `main`. The resulting source integration head is `0ff10f8e40983577faaabc104d51749fdb573457`.

| PR | Area | Merged PR source head | Base before merge | Exact merge commit | Merge date (UTC) |
|---|---|---|---|---|---|
| #21 | Resolver reservation, authorization and recovery | `d58919327770bd7eda354067f1eb55c7add1f207` | `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5` | `2e88302f9914f92aebc6a78c8e63c08e34c96f29` | 2026-12-21 13:08:06 |
| #28 | Jira adapter hardening and bounded API audit | `265e53e97afd612f7c3d3b96099cb5658dddb5e0` | `2e88302f9914f92aebc6a78c8e63c08e34c96f29` | `1010aa95d7beadd2e29c0cc17c52dfc21bdeb7c7` | 2026-12-21 14:04:32 |
| #34 | Forge platform configuration and validation | `8c44ef2393f782d7ff38a704a6a437939435bea7` | `1010aa95d7beadd2e29c0cc17c52dfc21bdeb7c7` | `c2ca230100d20c3764d8c9af7702e07b717b85c5` | 2026-12-21 14:50:10 |
| #32 | Consolidated application workflow and judge documentation | `3cd8dda435a2161afcac68435930a52a16d045e7` | `c2ca230100d20c3764d8c9af7702e07b717b85c5` | `7b9156636aed28bee00edcc57a5aef28c9db0d23` | 2026-12-21 15:05:40 |
| #23 | Frontend approval and recovery result states | `a66aa5aca3c44b3502326bb37f415339f60e79d7` | `7b9156636aed28bee00edcc57a5aef28c9db0d23` | `0ff10f8e40983577faaabc104d51749fdb573457` | 2026-12-21 16:03:31 |

Current integrated source: [`0ff10f8e40983577faaabc104d51749fdb573457`](https://github.com/sharanyasharma8/atlassian-codegeist-2026/commit/0ff10f8e40983577faaabc104d51749fdb573457).

## 2. PR-head validation evidence

These checks ran against PR #23's source head `a66aa5aca3c44b3502326bb37f415339f60e79d7`. They are PR-head evidence, not post-merge-main results.

| Run | Workflow / event | Exact SHA | Result | Evidence and limitations |
|---|---|---|---|---|
| [50830609951 — Application module tests](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830609951) | Normal `pull_request` CI | `a66aa5aca3c44b3502326bb37f415339f60e79d7` | **PASS — 176/176**, 0 failed, 0 skipped | JSX build, frontend ESLint/no-undef, syntax checks and all eight application/frontend suites passed. Strict-only required-file preflight and manifest-validation steps were skipped because this was normal PR CI. |
| [50831283165 — Application module tests](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50831283165) | Manual `workflow_dispatch`, `validation_mode=integrated-release` | `a66aa5aca3c44b3502326bb37f415339f60e79d7` | **PASS — 176/176**, 0 failed, 0 skipped | Strict PR-head validation. The job log confirms `VALIDATION_MODE=integrated-release`, complete required-file preflight, structural manifest validation and regression, JSX build, mandatory ESLint/no-undef, syntax checks and all eight fixed test groups. |
| [50830610054 — Forge platform validation](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830610054) | Normal `pull_request` platform CI | `a66aa5aca3c44b3502326bb37f415339f60e79d7` | **PASS — 140/140**, 0 failed, 0 skipped | Locked dependency install, structural manifest validation and platform workflow application tests passed. **Authenticated Forge CLI lint was skipped** because protected `FORGE_EMAIL` and `FORGE_API_TOKEN` credentials were unavailable. |

### Independent source/security reviews

- **PR #23 exact source head:** Account 5 recorded **PASS — independent source/security review** for `a66aa5aca3c44b3502326bb37f415339f60e79d7` ([PR #23 review](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/23#pullrequestreview-6443841173)). The review is an exact-head source review; the review submission was a `COMMENTED` event containing an explicit PASS verdict, not a GitHub `APPROVED` review state.
- **Integrated main:** Account 5 separately recorded **SOURCE/SECURITY: PASS** on exact main SHA `0ff10f8e40983577faaabc104d51749fdb573457` ([PR #23 discussion, comment 7918748593](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/23#issuecomment-7918748593)). This is an independent review of the integrated main tree, not a transfer of the PR-head review and not release authorization.

## 3. Post-merge main validation evidence

| Run | Workflow / event | Exact SHA | Result | Evidence and limitations |
|---|---|---|---|---|
| [50841256170 — Application module tests](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50841256170) | Normal `push` Application CI on `main` | `0ff10f8e40983577faaabc104d51749fdb573457` | **PASS — 176/176**, 0 failed, 0 skipped | JSX build, frontend ESLint/no-undef, syntax checks and all eight application/frontend suites passed. This was normal development-mode Application CI. Strict-only required-file preflight and manifest-validation steps were skipped; it was **not** a `workflow_dispatch` strict run. |
| Account 5 integrated-main source/security review | Independent source review | `0ff10f8e40983577faaabc104d51749fdb573457` | **PASS — source/security only** | Reviewed the exact current main tree. The review expressly says main's strict `integrated-release` dispatch is NOT RUN and hosted release gates remain open. |

### Strict validation on final main after PR #52

<badge>**PENDING — NOT RUN**</badge>

No strict `workflow_dispatch` integrated-release result has been supplied for the final main SHA that will result after PR #52 merges. The successful strict run [50831283165](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50831283165) belongs to PR #23 head `a66aa5aca3c44b3502326bb37f415339f60e79d7`. The successful main run [50841256170](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50841256170) is a normal `push` Application run. Neither can be relabelled as strict validation on final main.

**Account 1 handoff:** after PR #52 merges, run `.github/workflows/app-module-tests.yml` from the resulting exact `main` SHA with `workflow_dispatch` and `validation_mode=integrated-release`. Record the resulting SHA, workflow URL, preflight/manifest/JSX/ESLint outcomes and eight-suite counts here only after the run completes. Until that evidence is supplied, this row remains **PENDING / NOT RUN**.

## 4. Release and hosted-acceptance gates

These are separate from source integration and automated CI. No item below may be closed by a unit test, fixture, mocked request, workflow declaration or source review alone.

| Gate | Status | Current evidence / closure requirement |
|---|---|---|
| Authenticated Forge CLI lint | **NOT RUN / BLOCKED** | Run [50830610054](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830610054) explicitly skipped authenticated lint because protected `FORGE_EMAIL` and `FORGE_API_TOKEN` were unavailable. Structural manifest validation passed but is not authenticated CLI lint. Close only with a successful credentialed Forge CLI lint result on the integrated main source. |
| Strict integrated-release validation on final main | **PENDING / NOT RUN** | Account 1 must supply the manual `workflow_dispatch` result for the exact main SHA after PR #52 merges. See Section 3. |
| Authorized non-production deployment | **BLOCKED / NOT RUN** | No owner-authorized deployment to a named non-production Jira Cloud site is evidenced. Obtain explicit app-owner authorization, deploy the existing registered app through the main-only development deployment workflow and retain the deployment/install evidence. |
| Custom Entity Store index activation | **NOT VERIFIED** | The manifest declares `leaseExpiresAt` and `by-schema-status-completed-at`; platform CI validates structure only. Obtain deployment evidence showing both `efo-approval` indexes in **ACTIVE** state on the authorized test tenant. |
| Hosted storage and transactions | **NOT RUN** | Resolver tests use in-memory state or mocked storage adapters. No hosted persistence, `FAIL_IF_EXISTS`, conditional transaction, stale-token, concurrency or persisted-record evidence is recorded. Complete the authorized hosted storage matrix and retain sanitized results. |
| Scheduled retention | **NOT RUN** | The daily trigger and handler are declared and compaction/cursor behavior is unit-tested. No actual scheduled invocation against hosted rows, invocation outcome or persisted five-field tombstone evidence is recorded. |
| Live two-manager Jira acceptance | **NOT RUN** | No installed non-production two-manager acceptance run is recorded. Use separate Manager A and Manager B accounts to verify current-user visibility/redaction, authorization, create/assign/link, partial-write recovery and no duplicate create using the same saved issue key. |
| 90-day retention-policy approval | **BLOCKED — APPROVAL NOT RECORDED** | Implementation and unit tests do not constitute policy approval. Obtain explicit, recorded project/data-owner approval for the 90-day detailed-record retention policy. |
| Judge installation link | **NOT ISSUED / NOT VERIFIED** | No production deployment and external Forge sharing proof, generated installation link or independent-account installation test is recorded. Do not use a development URL or guessed link. |
| Public demo and Devpost submission | **NOT RECORDED / NOT SUBMITTED** | No public YouTube recording URL or Devpost submission receipt is recorded. The storyboard target is 4 minutes 40 seconds; publish only footage of the actual installed app after live acceptance. |
| Manual Jira page launch | **NOT RUN** | The deployment workflow does not prove that the Jira global page opens. After installation, manually launch the app as a real Jira user and retain acceptance evidence. |

## 5. Evidence interpretation rules

1. A normal `pull_request` or `push` run proves only the checks actually executed for that event and exact SHA. It is not a strict `workflow_dispatch` run.
2. A strict PR-head pass is not a strict pass on a later merge commit or final main SHA.
3. A structural manifest check is not authenticated Forge CLI lint.
4. Fixture output, unit tests, in-memory storage, mocked Jira adapter requests and resolver harnesses are automated software evidence. They are not hosted Custom Entity Store or live Jira acceptance.
5. A manifest declaration or workflow configuration does not prove deployment, index activation or scheduled execution.
6. Account 5's source/security PASS does not grant deployment authorization, data-owner approval or overall release approval.
7. Preserve **PASS**, **NOT RUN**, **NOT VERIFIED** and **BLOCKED** as distinct states. Do not change a gate to PASS without its specified evidence.

## 6. Current conclusion

**Integrated source and recorded automated checks: PASS within the exact scopes above. Overall release: BLOCKED / NOT READY.** The final-main strict run and every hosted, authorization, governance and submission gate listed in Section 4 remain open until direct evidence is recorded.
