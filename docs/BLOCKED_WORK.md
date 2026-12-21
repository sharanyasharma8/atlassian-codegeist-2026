# Release blockers and integration register

**Status date:** December 21, 2026

**Release status:** Not ready for judge installation or final submission.

This register separates repository implementation, branch CI, independent QA, Forge deployment, live Jira acceptance and Devpost deliverables. Passing CI does not override an open security or robustness finding.

## Evidence ledger

Test counts are exact-head evidence. Do not add them together or present them as a cumulative total.

### Accepted main baseline

- Main commit: `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`.
- [Run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752): **74/74 passed, 0 failed**.
- This is the accepted-main application baseline. It does not include the open backend, adapter and frontend feature changes.

### Independent feature branch CI

| PR | Current exact head | Latest independent CI | State |
|---|---|---|---|
| #21 approval backend | `e473f9093499dc9fbf11b01abafcbe17e32b090b` | [50788784450](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788784450): 109/109 application; [50788784443](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788784443): 9/9 contract | Resolver visibility preflight and 90-day tombstone are implemented and unit-tested. The real adapter method is absent from PR #28, so adapter-to-resolver security is not yet verified. Account 5 re-review pending. |
| #28 Jira adapter | `d5bcc289d2480d2fd789bd565203023e29c8185c` | [50787139936](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787139936): 118/118 application; [50787140321](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787140321): 9/9 contract | Contains the three adapter corrections and tests, but does not export `checkEngineeringIssueVisibility`. Based on old PR #21 head `dd9c1da4b70025c3725b1b478b58cb34e45d8a02`; current backend is `e473f9093499dc9fbf11b01abafcbe17e32b090b`. GitHub reports 6 ahead/5 behind and not mergeable. Rebase and rerun. |
| #23 frontend | `b420d590279d9f5d9e8b23a63b02530491577fac` | [50788489433](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788489433): 110/110 application; [50788489487](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788489487): 9/9 contract | Open and draft. JSX, ESLint and all three frontend regression files passed. Includes PR #20. Redacted-result presentation does not replace the backend adapter visibility check. |

### PR #28 adapter corrections after the QA candidate

The latest PR #28 code and tests now address the three adapter findings from Account 5's review:

- **Duplicate Jira issue keys across pages:** identical issue keys are deduplicated before engine input. Conflicting material records are excluded, the source is marked incomplete and a warning is emitted. Tests cover identical and conflicting duplicates and verify incomplete coverage.
- **Active-work descriptions:** active-work requests now ask only for `assignee`, `status`, `resolution` and `duedate`. An integration test asserts the exact fields and verifies that `description` is absent.
- **Reverse directional-link retry:** only the requested engineering-outward/customer-inward endpoint orientation suppresses a retry. A reverse-direction regression is present.

These corrections passed the latest PR #28 run with 118/118 application tests and 9/9 contract tests. They post-date candidate `407aab5`; Account 5 must re-review the rebased adapter branch before these findings are recorded as QA-cleared.

### PR #21 resolver and retention update

The latest PR #21 head `e473f9093499dc9fbf11b01abafcbe17e32b090b` adds `authorizeSavedIssue()` and calls the visibility check before returning saved issue-specific results across completed, pending/conflict, claim-race and recovery paths. The adapter call is `checkEngineeringIssueVisibility({ issueKey })`. Denied or inconclusive checks return a minimal redacted acknowledgement. Resolver tests cover completed cross-manager replay, denied pending/conflict replay and the redaction response.

The same head implements the 90-day detail-retention design: completed records older than 90 days are compacted to a schema-version-3 deduplication tombstone holding operation identity, terminal status and completion time. A test verifies compaction and confirms the tombstone still prevents a second create. Exact-head CI passed 109/109 application and 9/9 contract tests.

The adapter method is not yet exported by PR #28, and these backend tests stub the dependency. Account 5 has been asked to re-review PR #21 head `e473f909...`; there is no new QA verdict yet. Project/data-owner approval and live Custom Entity Store/scheduled-trigger verification are also outstanding.

### PR #32 docs and consolidated workflow

- PR #32 is the preferred release documentation and application workflow path.
- PR #32 docs-only head `2e7664ddbcb9cca1f294117bd11ac38eee1d6b2d` passed **74/74 tests, 0 failed, 0 skipped** in [run 50789736996](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50789736996). Its checkout lacks the frontend feature source/configuration, so conditional frontend ESLint and frontend regression tests are not evidenced by this docs-only run.
- The consolidated workflow retains Node.js 26, JSX bundling, ESLint 10.17.0, shared/backend syntax checks, contract, engine, fixture, resolver, adapter and all three frontend regression test files, plus README/docs path triggers.
- The standalone contract and engine workflow files were removed only after their test groups were included in this consolidated workflow and exercised on the integrated candidate.

### Temporary integrated QA candidate and final verdict

Account 5's final independent verdict on temporary QA PR #36 was:

**VERDICT: FAIL. Release is not approved.**

- Candidate commit: `407aab5e85d92404c98f6201872aa07f8748e541`.
- Base/main: `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`.
- Backend PR #21 snapshot: `ba022a557e3a947a53a2f13a774e2c7eaab0e404`.
- Adapter PR #28 snapshot: `b540b9473f7715d7bec47665643f5571a37f1ec1`.
- Frontend PR #23 snapshot: `cc837c66c521cf660edffdcc63d7af2f5f0e1ea0`, including PR #20.
- Docs/CI PR #32 snapshot: `2da3b767a7079ad7448746fc9ff8b9072fcc2e81`.
- [Combined workflow 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876): **150/150 passed, 0 failed, 0 skipped**. JSX bundle, frontend ESLint, syntax checks and all combined test groups succeeded.
- PR #36 was closed unmerged.

This 150-test result belongs only to candidate `407aab5`. It is not the 74-test accepted-main baseline, not the sum of separate feature branch runs, and not the current PR #21/#28/#23 heads or main. It used old branch snapshots, before the later replay authorization, retention, adapter and frontend updates. Passing tests did not clear the security or adapter findings.

## Account 5 final QA findings and current status

The final FAIL report identified **two P1 findings and five P2 findings** on candidate `407aab5`. The verdict remains attached to that exact candidate. Later branch changes are not a new QA verdict.

### P1 — completed approval replay authorization

The original candidate exposed saved issue-specific details without checking target issue visibility in the requesting manager's Jira context.

The latest PR #21 backend now preserves the global site/project/cluster reservation key and calls `checkEngineeringIssueVisibility({ issueKey })` before returning saved details. Denied or inconclusive checks return one minimal `created[]` acknowledgement with `redacted: true`. Completed replay, pending/conflict redaction and the 90-day tombstone have resolver tests on PR #21 head `e473f909...`; its application/contract runs passed 109/109 and 9/9.

**End-to-end gate remains open:** PR #28's current adapter still does not implement/export `checkEngineeringIssueVisibility({ issueKey })`. The current resolver tests stub this method. Implement and test the real current-user Jira GET (200 exact-key match, redacted 403/404, typed fail-closed errors), rebase PR #28, run adapter-to-resolver no-leak tests and obtain Account 5 re-review. The earlier 407aab5 verdict remains FAIL.

### P1 — authenticated Forge lint, deployment and independent Jira acceptance remain unverified

PR #34 latest head is `3e1b5aad4fd786bed34330de29ac5af07e417358`, still based on PR #21's old head `ba022a557e3a947a53a2f13a774e2c7eaab0e404`. Its successful [platform workflow 50786240549](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50786240549) passed structural manifest validation and 105/105 application tests. The authenticated Forge CLI lint and enforcement steps were **skipped** because `FORGE_EMAIL` and `FORGE_API_TOKEN` were not configured. Rebase PR #34 after the adapter/backend stack is frozen. No authenticated lint, deployment, independent Jira installation or live Jira read/write acceptance is evidenced.

### P2 — duplicate Jira issue keys across pages

The latest PR #28 head deduplicates identical keys and excludes conflicting records while marking source coverage incomplete. Identical/conflicting duplicate tests passed in its 118-test application run. Account 5 re-review is pending after rebase.

### P2 — unnecessary active-work descriptions

The latest PR #28 head requests only assignee, status, resolution and due date for active-work. The exact request-field regression asserts description is omitted. It passed in the 118-test application run. Account 5 re-review is pending after rebase.

### P2 — reverse directional-link retry

The latest PR #28 head checks the exact engineering-outward/customer-inward orientation and includes a reverse-direction retry regression. It passed in the 118-test application run. Account 5 re-review is pending after rebase.

### P2 — detailed completed approval retention

The latest PR #21 head implements the proposed 90-day retention policy. After 90 days, the detailed record is conditionally compacted to a durable schema-version-3 tombstone containing the operation hash, terminal status and completion timestamp. The resolver test proves that a compacted tombstone prevents a duplicate create. Project and data-owner approval, Account 5 re-review and live Custom Entity Store/scheduled-trigger validation remain outstanding. Do not apply a short TTL to the whole approval record.

### P2 — stale PR #28 base dependency

PR #28 remains based on old PR #21 head `dd9c1da4b70025c3725b1b478b58cb34e45d8a02`, while current PR #21 is `e473f9093499dc9fbf11b01abafcbe17e32b090b`. It is 6 commits ahead and 5 behind and is not mergeable. Rebase the adapter delta onto the final reviewed backend, preserve all new regressions and rerun application and contract workflows.

PR #34 is separately still based on the previous PR #21 head `ba022a557e3a947a53a2f13a774e2c7eaab0e404`; rebase it after the backend/adapter stack is frozen.

## Forge source integration required

The app has been reported as registered in the Codegeist 2026 developer space. The original generated Forge CLI source directory is not in this repository.

Required from the original registered project:

- The real root `manifest.yml`, including the existing `app.id`, module definitions, runtime, resources and permissions.
- The original `package.json` and package lockfile with the dependencies selected for that app.
- Any generated Forge project files and source/configuration required to build and deploy the registered app.

The repository currently has no verified root manifest, package file or package lockfile integrated with the application source.

Do not run `forge create` or `forge register`. Do not invent an app ID, replace the generated manifest, or copy local authentication state such as the CLI-managed `.forge` directory into the repository.

## Production deployment and judge installation

Account 1 has been asked to confirm whether the registered app is deployed to production and externally shared, and to provide the tested installation link if it exists. No such confirmation or link is available in the reviewed PR discussion.

Before judge installation can be claimed:

1. Integrate the original scaffold and verified dependency files.
2. Validate the manifest and packages with the Forge CLI.
3. Confirm the `efo-approval` entity and `storage:app` scope match the resolver.
4. Deploy the existing app to production.
5. Enable external Sharing in the Developer Console and select Jira as the product.
6. Install from the real distribution link on a separate Jira Cloud test site.
7. Verify the app appears in Jira Apps navigation and opens successfully.

A working judge installation link is a Codegeist requirement. Do not add a guessed link.

## Live Jira acceptance

The following tests still require the deployed app and a prepared Jira test site:

- Read selected customer and engineering projects using a non-contributor Jira user.
- Verify that project permissions and issue-level security are respected.
- Show confirmed links, possible matches and scoped no-match results using real Jira records.
- Check historical assignee changes and current assigned-work counts.
- Approve one uncovered cluster and verify issue creation, selected assignee, customer issue links and execution-pack description in Jira.
- Test completed approval replay from a second manager who cannot browse the target issue. Confirm the response is redacted.
- Test duplicate Jira issue keys returned on overlapping search pages and verify safe deduplication or incomplete coverage.
- Verify active-work search requests only fields used by workload calculations.
- Test assignment and partial-link retry without creating a second issue.
- Test an ambiguous create result and duplicate marker case. Ordinary create retry must remain blocked until manual reconciliation.
- Verify the `efo-approval` Custom Entity Store, conditional transactions and lease recovery on Forge.

No deployment, installation or live Jira read/write/recovery test is claimed.

## Performance verification

The Jira API request-count audit on PR #28 is a bounded control-flow/request-count analysis, not an observed latency benchmark. Live Forge invocation timings and Jira tenant traces are unavailable. Measure dashboard analysis and approval operations on the deployed test app before claiming that worst-case operations fit the Forge invocation limit.

## Submission materials

- [ ] Complete the current-user adapter method `checkEngineeringIssueVisibility({ issueKey })` and real adapter-to-resolver 200/403/404/failure regressions.
- [ ] Obtain Account 5 re-review of PR #21 head `e473f909...` and the rebased PR #28 adapter head; the verdict on temporary candidate `407aab5` remains FAIL.
- [ ] Rebase PR #28 onto the final reviewed PR #21 head, preserve the three adapter corrections and tests, and rerun application and contract CI.
- [ ] Rebase PR #34 onto the final backend/adapter stack, pass authenticated Forge CLI lint with protected secrets, then perform development deployment and independent Jira installation/live acceptance.
- [ ] Obtain project and data-owner approval for the 90-day detailed-field retention and durable tombstone policy. Validate scheduled and opportunistic compaction against the real Custom Entity Store.
- [ ] Rebase and integrate PR #23 after backend/adapter work. PR #23 contains PR #20; do not integrate PR #20 separately.
- [ ] Retain PR #32 as the preferred documentation and consolidated CI path. Do not merge PR #22 as a separate copy.
- [ ] Run the final common application workflow on main, including frontend ESLint and all three frontend regression files.
- [ ] Obtain a new Account 5 verdict on the exact final integrated main head.
- [ ] Integrate and verify the original Forge scaffold and manifest/package configuration.
- [ ] Verify external sharing and a real installation link through an independent Jira Cloud site.
- [ ] Complete live Jira reads, approved writes, issue-security replay and recovery acceptance.
- [ ] Record and publish the actual application demo video under five minutes.
- [ ] Complete Devpost fields and verify the entry is submitted.

See [the submission checklist](SUBMISSION_CHECKLIST.md), [judge setup](JUDGE_SETUP.md) and [demo storyboard](DEMO_STORYBOARD.md).

## Integration order

1. Complete the real `checkEngineeringIssueVisibility({ issueKey })` read-only adapter method on PR #28, matching the resolver contract in PR #21. Preserve exact-key validation, 403/404 redaction and fail-closed transient-error behavior.
2. Rebase PR #28 onto current PR #21 head `e473f909...`. Keep the duplicate-page, active-field and directional-link regressions; run application and contract workflows on the new exact head.
3. Obtain Account 5 review of the exact PR #21 and rebased PR #28 heads, including cross-manager completed/pending/conflict/recovery redaction and the 90-day tombstone.
4. Obtain project and data-owner approval for the 90-day detail-retention policy and validate compaction and tombstone durability in the real Custom Entity Store.
5. Rebase PR #34 onto the final backend/adapter head, run authenticated Forge lint and deployment guard validation, then perform the development deployment and independent Jira installation checks.
6. Rebase/integrate PR #23 after backend and adapter work. It contains PR #20; do not integrate #20 separately.
7. Retain PR #32 as the preferred documentation and consolidated CI path. Do not merge PR #22 separately.
8. Run the final combined workflow on main and obtain a new Account 5 verdict for that exact commit. Candidate `407aab5` remains a FAIL.
9. Complete production deployment, external sharing, verified installation link, live Jira acceptance, public demo video and Devpost submission.

No pull request is merged automatically by this register.

