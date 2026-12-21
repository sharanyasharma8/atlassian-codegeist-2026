# Release blockers and integration register

**Status date:** December 21, 2026

**Release status: FAIL / NOT READY.**

This register separates source-level security review, branch CI, cross-module integration, Forge validation, deployment, live Jira acceptance and submission deliverables. Passing independent branch tests does not establish that the branches work together or that the app is ready for judges.

## Evidence ledger

Test counts belong to the exact commit and workflow run shown. Do not add independent branch counts together.

### Accepted main baseline

- Main commit: `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`.
- [Run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752): **74/74 passed, 0 failed**.
- This is the accepted-main baseline only.

### Current independent branch CI

| PR | Exact head | CI evidence | Review and integration state |
|---|---|---|---|
| #21 approval backend | `d5d529c7e231ae370d8d61675a953f3f9722a747` | [50792512683](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792512683): **115/115 application**; [50792512665](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792512665): **9/9 contract** | Account 5's exact-head independent review marks resolver/security logic **PASS**, not final release sign-off. PR #21 is open and unmerged. |
| #28 Jira adapter | `686e2694c30672fa7a31dc7240ceb11b77a563c0` | [50791667324](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50791667324): **125/125 application**; [50791667199](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50791667199): **9/9 contract** | Account 5 marks the visibility API and the three adapter P2 regression areas **PASS**. A real adapter-to-resolver visibility-denial test remains blocked. PR #28 still has the old backend base and is unmergeable. |
| #23 frontend | `b420d590279d9f5d9e8b23a63b02530491577fac` | [50788489433](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788489433): **110/110 application**; [50788489487](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788489487): **9/9 contract** | JSX, ESLint and all three frontend suites passed. Account 4 confirmed the final no-key response contract; Account 5's frontend privacy re-review is **PASS**. PR #23 remains draft. |
| #34 Forge platform | `aedcbbeeba81c3cc99760c57385ff0a69c7043d4` | [50791364306](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50791364306): structural validation and **108 application tests passed** | Locked `npm ci` and structural checks passed. Authenticated Forge CLI lint was explicitly skipped because the required secrets were unavailable. Manifest is missing `originatingAccountId`; PR #34 remains draft and based on an older backend. |
| #32 docs and consolidated workflow | Documentation revision `1d43d9e60a712c6f9cbbd543ca28b5dde685b36f` | [50798283340](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50798283340): **74/74 passed** | Docs-only pull-request run. JSX bundle passed. Integrated-release preflight was skipped because the event was not `workflow_dispatch`. ESLint and all three frontend suites were absent/skipped; only contracts, engine, fixtures, resolver and adapter tests ran. Later PR #32 changes are documentation-only; this is not final application validation. |

## Corrected security and adapter status

### PR #21 resolver security: PASS at branch level

The frozen backend head `d5d529c7e231ae370d8d61675a953f3f9722a747` corrects the earlier no-issue-key disclosure:

- The initial reservation stores immutable `originatingAccountId`. Lease recovery may change `reservedByAccountId`, but that mutable owner does not grant cross-manager access.
- Before an issue key exists, only the originating manager receives saved pending/conflict intent. Another manager receives one minimal redacted `created[]` acknowledgement and no same-cluster `pending[]`, `failures[]` or `conflicts[]` details.
- Once an issue key exists, the resolver calls `checkEngineeringIssueVisibility({ issueKey })` in the invoking user's Jira context. Only a plain object with exactly one own key, `visible: true`, authorizes details. Denied, thrown, malformed, non-plain or extended responses fail closed.
- Tests cover completed, pending/conflict, claim-loser and expired-reservation denial paths, including the initial held-create/no-key race, immutable-origin behavior, transient/malformed visibility responses and duplicate-prevention tombstones.

Account 5's exact-head review records the backend resolver/security logic as **PASS**. It explicitly states that this is not final release sign-off. The review also notes that real Forge Custom Entity Store transactions, scheduled invocation and persisted `originatingAccountId` are not verified until platform integration and live acceptance.

### PR #28 adapter: direct contract and P2 regressions PASS; resolver integration BLOCKED

At `686e2694c30672fa7a31dc7240ceb11b77a563c0`, the adapter exports `checkEngineeringIssueVisibility({ issueKey })` through the current-user `api.asUser().requestJira()` binding. It performs a read-only GET selecting only the issue key, validates exact key equality on HTTP 200, maps 403/404 to minimal visibility results, and throws sanitized errors for network, 5xx, malformed and unexpected responses.

Account 5 independently marked the direct visibility API tests and all three adapter P2 regression areas **PASS**:

- Identical duplicate issue keys across JQL pages collapse once; conflicting duplicate material is excluded and marks source coverage incomplete.
- Active-work JQL requests only `assignee`, `status`, `resolution` and `duedate`; `description` and `issuelinks` are excluded.
- Directional link matching uses asymmetric `Blocks` / `is blocked by` labels and tests reverse-direction creation plus exact-orientation idempotency.

One integration regression remains: wire the real `createJiraAdapter()` into `createResolverHandlers()`, make Manager B's current-user target-issue GET return 403 or 404, and assert the exact minimal redacted acknowledgement. The backend tests currently mock the visibility method, while adapter tests test its HTTP behavior separately.

PR #28 still targets historical backend base `dd9c1da4b70025c3725b1b478b58cb34e45d8a02`, not final PR #21 head `d5d529c7e231ae370d8d61675a953f3f9722a747`. Rebase while preserving its five-file scope, add the integration regression, rerun application and contract workflows on the rebased exact head, and obtain a fresh review.

### PR #23 frontend privacy: PASS at branch level

The frontend consumes the agreed minimal no-key acknowledgement:

```js
{ clusterId, status: "completed", alreadyProcessed: true, redacted: true }
```

Account 4 confirmed that the mapper sanitizes this response before view-model construction and suppresses same-cluster issue-specific created, pending, failure and conflict details. Account 5's frontend privacy re-review is **PASS**. PR #23's own CI also passed JSX bundling, ESLint and all three frontend regression suites. PR #23 remains draft and must be integrated only after the backend and adapter dependency stack is aligned.

## Forge manifest and platform blockers

PR #34's draft branch now contains a root `manifest.yml`, `package.json`, package lockfile, platform validation workflow and development deployment workflow. It preserves the registered Forge App ID and existing scopes. This source is not on accepted main and has not been deployed.

The current PR #34 manifest entity `efo-approval` includes `schemaVersion`, `recordType` and `operationHash`, but it does **not** declare `originatingAccountId: string`. Add this attribute and make the structural validator require it before rebasing/integration. The platform branch is based on older PR #21 head `ba022a557e3a947a53a2f13a774e2c7eaab0e404`; rebase it onto the final backend/adapter stack and rerun platform validation.

Run 50791364306 passed locked dependency installation, manifest structure checks and 108 application tests. Authenticated Forge CLI lint was explicitly skipped because `FORGE_EMAIL` and `FORGE_API_TOKEN` were unavailable. No authenticated lint, deployment, index activation, installation or app launch is verified.

The 90-day detail period and durable tombstone policy also require project/data-owner approval. Unit tests do not verify Custom Entity Store transaction behavior, eventual-consistency handling, index cursor behavior or scheduled-trigger execution in Forge.

## PR #32 documentation and strict release workflow

PR #32 remains the preferred documentation and consolidated workflow path. PR #22 is superseded and closed unmerged; do not merge it separately.

At documentation revision `1d43d9e60a712c6f9cbbd543ca28b5dde685b36f`, normal pull-request run [50798283340](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50798283340) passed 74/74. The workflow log confirms:

- The required-file `integrated-release` preflight was skipped because the event was `pull_request`, not `workflow_dispatch`.
- JSX bundling of the existing `src/frontend/index.jsx` passed.
- The ESLint configuration was absent, so the development-mode lint step reported a skip.
- The three frontend helper modules and their three regression suites were absent.
- The executed test list was contracts, engine, fixtures, resolver and adapter only.

The manual `workflow_dispatch` input `validation_mode=integrated-release` requires all frontend/backend sources and tests, then runs JSX bundling, ESLint/no-undef and the fixed eight-suite test list: frontend approval validation, approval results, execution pack, shared contracts, engine, fixtures, resolver and Jira adapter. A missing required file fails preflight rather than silently reducing coverage.

Strict mode has **not** been run. No current combined candidate contains the final backend, rebased adapter, frontend and corrected platform manifest. The later audit branch `audit/account5-integrated-qa-20261221` at `237a91c61310f4bbdf8e9f1b710c43d403878348` is not a candidate: its resolver/adapter source differs from the latest frozen branches, it has no manifest, and its application workflow run [50771644283](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771644283) failed. Do not use it for release validation.

## Historical temporary integrated candidate

Account 5's final verdict on temporary PR #36 applies to exact candidate `407aab5e85d92404c98f6201872aa07f8748e541` only:

- Backend snapshot: `ba022a557e3a947a53a2f13a774e2c7eaab0e404`.
- Adapter snapshot: `b540b9473f7715d7bec47665643f5571a37f1ec1`.
- Frontend snapshot: `cc837c66c521cf660edffdcc63d7af2f5f0e1ea0`.
- Docs/CI snapshot: `2da3b767a7079ad7448746fc9ff8b9072fcc2e81`.
- [Run 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876): **150/150 passed, 0 failed, 0 skipped**.
- Account 5 verdict: **FAIL — release not approved**. PR #36 was closed unmerged.

Preserve this historical verdict, but do not apply it as an independent verdict on the later branch heads. The new branch-level reviews above do not turn the old candidate into a current candidate or a release approval.

## Remaining release gates

1. Rebase PR #28 onto PR #21 head `d5d529c7e231ae370d8d61675a953f3f9722a747`, preserve its five-file delta, add the real adapter-to-resolver visibility-denial regression, rerun exact-head application/contract CI and obtain re-review.
2. Rebase PR #34 onto the final backend/adapter stack. Add `originatingAccountId: string` to `efo-approval`, require it in the manifest validator and rerun structural/platform validation.
3. Integrate PR #21, the rebased PR #28, PR #23 and corrected PR #34 as one candidate. PR #23 contains PR #20; do not integrate #20 separately. Keep PR #23 draft until dependencies are aligned.
4. Run PR #32's manual `workflow_dispatch` with `validation_mode=integrated-release` against that exact candidate. Record the candidate SHA, workflow run URL, test count and every skipped step. All eight test suites must run; missing sources must fail preflight.
5. Obtain Account 5's independent verdict on the exact combined candidate. The backend logic, adapter components and frontend redaction reviews are branch-level passes, not a combined release verdict.
6. Obtain project/data-owner approval for 90-day detailed-field retention and the durable tombstone policy. Validate Custom Entity Store compaction, indexing and the scheduled trigger in the deployed test environment.
7. Configure protected Forge credentials, pass authenticated Forge CLI lint, validate the deployment workflow and perform the authorized development deployment.
8. Install the app on an independent Jira Cloud site. Verify current-user issue visibility, reads, approval writes, assignment, linking, storage, retention and recovery.
9. Enable external sharing, test the actual judge installation link and record a public YouTube demo shorter than five minutes.
10. Complete and verify the Devpost submission.

## Performance verification

The Jira API request-count audit is a bounded source-level control-flow analysis, not an observed latency benchmark. Live Forge invocation timings and Jira tenant traces are unavailable. Measure dashboard and approval operations on the deployed test app before making a performance guarantee.

## Integration control

PR #32 is the sole preferred documentation and consolidated CI candidate. PR #22 is superseded and closed without merging. No pull request is approved for merge by this register.