# Release blockers and integration register

**Status date:** December 21, 2026

**Release status:** Not ready for judge installation or final submission.

This register separates repository implementation, branch CI, independent QA, Forge deployment, live Jira acceptance and Devpost deliverables. Passing CI does not override an open security or robustness finding.

## Evidence ledger

Test counts are exact-head evidence. Do not add them together or present them as one cumulative total.

### Accepted main baseline

- Main commit: 0032b9b6a2bd5801e047a15c964c8cefe74dd6c5.
- [Run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752): **74/74 passed, 0 failed**.
- This is the accepted-main baseline only.

### Independent feature branch CI

| PR | Current exact head | Latest independent CI | Current status |
|---|---|---|---|
| #21 approval backend | e473f9093499dc9fbf11b01abafcbe17e32b090b | [50788784450](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788784450): 109/109 application; [50788784443](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788784443): 9/9 contract | Completed-replay visibility preflight and 90-day tombstone implementation pass branch tests. Account 5 has not re-issued an independent verdict. Adapter visibility method is absent from PR #28. A no-issue-key pre-creation reservation privacy scenario is under investigation pending reproduction/correction by Account 2. Backend security is not independently cleared. |
| #28 Jira adapter | d5bcc289d2480d2fd789bd565203023e29c8185c | [50787139936](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787139936): 118/118 application; [50787140321](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787140321): 9/9 contract | Deduplication/field-minimization implementation is present, but QA coverage is incomplete. Required duplicate-page and active-work field-request tests are missing. Reverse-link test uses symmetric Relates, not an asymmetric link type. Agreed visibility method is not exported. Branch remains 6 ahead/5 behind and unmergeable against current PR #21; rebase and retest. |
| #23 frontend | b420d590279d9f5d9e8b23a63b02530491577fac | [50788489433](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788489433): 110/110 application; [50788489487](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788489487): 9/9 contract | Open and draft. JSX, ESLint and all three frontend regression files passed. Includes PR #20. Redacted-result presentation does not replace backend adapter visibility. |

### PR #28 adapter findings: implementation present, QA coverage incomplete

The latest PR #28 source contains implementation changes, but required regression evidence is not complete:

- **Duplicate Jira keys across pages.** Source normalization deduplicates keys and marks conflicting records incomplete. Account 5 found no adapter regression exercising an identical key across two continuation pages and no conflicting same-key page regression. Add both and assert incomplete source coverage prevents false uncovered classifications.
- **Active-work field minimization.** Active-work requests only assignee, status, resolution and duedate. The required assertion against the actual request body's fields array, proving description is absent, is missing.
- **Directional link retry.** Source matching compares endpoint orientation. The current reverse-direction regression uses symmetric Relates labels, so it does not prove directionality. Replace it with an asymmetric type such as Blocks / is blocked by and assert both reverse-direction creation and exact-orientation idempotency.
- **Visibility adapter dependency.** PR #28 does not export checkEngineeringIssueVisibility({ issueKey }) and lacks the required 200/403/404/malformed/mismatched-key tests.

The 118/118 application and 9/9 contract results are branch-local. They do not prove these missing regressions or end-to-end visibility authorization.

### PR #21 backend changes and privacy investigation

The latest PR #21 head adds authorizeSavedIssue() before returning saved issue-specific details for completed, pending/conflict, claim-race and recovery paths. Denied or inconclusive issue visibility returns a minimal redacted acknowledgement. The same head implements 90-day completed-record detail retention and compaction to a schema-version-3 tombstone. Branch tests cover completed cross-manager replay, denied pending/conflict replay and tombstone duplicate prevention. Exact-head CI passed 109/109 application and 9/9 contract tests.

Account 5 has not issued a fresh independent verdict on this newer backend head. PR #28 still lacks the matching real adapter method, and current tests stub that dependency.

Account 4 also identified a pre-creation reservation privacy scenario. When a reservation has no Jira issue key, the visibility check cannot run. Pending/conflict response helpers may still disclose reservation status, creation details, assignee information or saved/submitted intent. This is under investigation pending reproduction and correction by Account 2. Do not report the backend security gate independently cleared.

The 90-day detail period and tombstone lifetime also require project/data-owner approval. Live Custom Entity Store compaction and the scheduled retention trigger remain unverified.

### PR #32 docs and consolidated workflow

- PR #32 is the preferred release documentation and application workflow path.
- Docs-only head 707e8a32c68ad4191aaa31369d1c5432378d9ba3 passed **74/74 tests, 0 failed, 0 skipped** in [run 50792919244](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792919244).
- The existing `src/frontend/index.jsx` was present and the JSX bundle check passed. The ESLint config, three frontend helper modules and three frontend regression files were absent. ESLint was skipped, and the test command executed contract, engine, fixture, resolver and adapter tests only. The 74/74 result is not frontend regression verification.
- The consolidated workflow retains Node.js 26, JSX bundling, ESLint 10.17.0, shared/backend syntax checks, contract, engine, fixture, resolver, adapter and all three frontend regression files, plus README/docs path triggers.
- A manual workflow_dispatch mode named integrated-release now fails when required frontend/backend files are missing, then executes a fixed mandatory test list of all requested suites. Development mode remains conditional. Strict mode has not yet been executed on an integrated candidate.
- The standalone contract and engine workflows were removed only after their test groups were included in the consolidated workflow and exercised on the temporary integrated candidate.

### Temporary integrated QA candidate and final verdict

Account 5's final independent verdict on temporary QA PR #36 was:

**VERDICT: FAIL. Release is not approved.**

- Candidate commit: 407aab5e85d92404c98f6201872aa07f8748e541.
- Base/main: 0032b9b6a2bd5801e047a15c964c8cefe74dd6c5.
- Backend PR #21 snapshot: ba022a557e3a947a53a2f13a774e2c7eaab0e404.
- Adapter PR #28 snapshot: b540b9473f7715d7bec47665643f5571a37f1ec1.
- Frontend PR #23 snapshot: cc837c66c521cf660edffdcc63d7af2f5f0e1ea0, including PR #20.
- Docs/CI PR #32 snapshot: 2da3b767a7079ad7448746fc9ff8b9072fcc2e81.
- [Combined workflow 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876): **150/150 passed, 0 failed, 0 skipped**. JSX bundle, frontend ESLint, syntax checks and all combined test groups succeeded.
- PR #36 was closed unmerged.

This 150-test result belongs only to candidate 407aab5. It is not the 74-test accepted-main baseline, not the sum of separate branch runs and not the latest PR #21/#28/#23 heads. It used old branch snapshots before the later backend visibility/retention, adapter and frontend changes. Passing tests did not clear the security or adapter findings.

## Account 5 final QA findings and current status

Account 5's final FAIL report applies to candidate 407aab5. Account 5 has not yet re-issued an independent verdict for the subsequent branch changes.

### P1 — completed approval replay and pre-creation reservation privacy

The PR #21 resolver now checks current-user visibility before returning saved issue details and emits a minimal redacted acknowledgement for denied or inconclusive checks. The branch tests pass. However, the real adapter method is missing from PR #28, so no end-to-end permission proof exists. Account 2 must also reproduce and correct the newly identified pre-creation no-issue-key reservation path. That investigation is open; do not mark the backend security gate clear.

### P1 — authenticated Forge lint, deployment and independent Jira acceptance

PR #34 remains draft at head 3e1b5aad4fd786bed34330de29ac5af07e417358, based on the older PR #21 head ba022a557e3a947a53a2f13a774e2c7eaab0e404. [Platform workflow 50786240549](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50786240549) passed structural manifest validation and 105/105 application tests. Authenticated Forge CLI lint and its enforcement step were skipped because FORGE_EMAIL and FORGE_API_TOKEN were not configured. No authenticated lint, deployment, independent Jira installation or live acceptance is verified.

### P2 — duplicate Jira issue keys across pages

Implementation is present, but the required identical and conflicting overlapping-page adapter regressions are missing. Add them and prove incomplete coverage is returned instead of a generic engine error.

### P2 — unnecessary active-work descriptions

Implementation is present, but the required actual-request assertion that the active-work fields array excludes description is missing.

### P2 — directional link retry preflight

Implementation is present, but the current reverse-link test uses symmetric Relates. Replace it with an asymmetric link type and verify both reverse-direction creation and exact-orientation idempotency.

### P2 — detailed completed approval retention

PR #21 implements 90-day detail retention and durable tombstone compaction, with a branch regression proving that the tombstone still prevents another create. Project/data-owner approval, Account 5 re-review, and live Custom Entity Store/scheduled-trigger validation remain outstanding.

### P2 — stale PR #28 base dependency

PR #28 remains based on old PR #21 head dd9c1da4b70025c3725b1b478b58cb34e45d8a02, while current PR #21 is e473f9093499dc9fbf11b01abafcbe17e32b090b. It is 6 commits ahead and 5 behind and is not mergeable. Rebase the adapter delta onto the reviewed backend, preserve existing implementation, add missing regressions and rerun application/contract CI.

PR #34 is separately based on the earlier PR #21 head ba022a557e3a947a53a2f13a774e2c7eaab0e404; rebase it after the backend/adapter stack is frozen.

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

