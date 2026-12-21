# Release blockers and integration register

**Status date:** December 21, 2026

**Release status:** Not ready for judge installation or final submission.

This register separates repository implementation, branch CI, independent QA, Forge deployment, live Jira acceptance and Devpost deliverables. Passing CI does not override an open security or robustness finding.

## Evidence ledger

Keep each result attached to its exact source and commit. Do not add the counts together.

### Accepted main baseline

- Main commit: 0032b9b6a2bd5801e047a15c964c8cefe74dd6c5.
- [Run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752): **74/74 passed, 0 failed**.
- This is the accepted-main application baseline, including PR #25 fixture analysis against independent ground truth. It does not include the open approval, adapter and frontend result changes.

### Independent feature branch CI

| PR | Exact head | Independent result | Current state |
|---|---|---|---|
| #21 approval backend | ba022a557e3a947a53a2f13a774e2c7eaab0e404 | [50776844402](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776844402): 106/106 application; [50776844434](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776844434): 9/9 contract | Open. Completed-approval replay authorization remains a P1. |
| #28 Jira adapter | b540b9473f7715d7bec47665643f5571a37f1ec1 | [50775506684](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50775506684): 115/115 application; [50775506760](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50775506760): 9/9 contract | Open and not mergeable against the current backend. Based on obsolete PR #21 head dd9c1da4b70025c3725b1b478b58cb34e45d8a02, not current head ba022a557e3a947a53a2f13a774e2c7eaab0e404. It must be rebased and retested. |
| #23 frontend | cc837c66c521cf660edffdcc63d7af2f5f0e1ea0 | [50771301433](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771301433): 106/106 application; [50771301409](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771301409): 9/9 contract | Open and draft. Includes all seven commits from PR #20. Rebase after backend and adapter work; do not merge PR #20 separately. |

### PR #32 documentation and consolidated workflow

- PR #32 is the preferred documentation and common-CI path. Its head before this refresh was 65539e43dd6fd4e8e4aa71e04390a351673971179a.
- [Run 50778427705](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778427705) passed **74/74** on the docs-only branch. Frontend checks were conditional and skipped because the frontend source and config were not present in that checkout.
- The consolidated workflow retains JSX bundling, ESLint 10.17.0, the three frontend regression test files and the shared contract, engine, fixture, resolver and Jira adapter test groups. It retains README/docs path triggers.
- The integrated candidate below executed all frontend checks and tests. The superseded standalone contract and engine workflow files were removed only after the consolidated replacement was exercised successfully.

### Temporary integrated QA candidate and final verdict

Account 5 issued its final verdict on temporary QA PR #36:

**VERDICT: FAIL. Release is not approved.**

- Candidate commit: 407aab5e85d92404c98f6201872aa07f8748e541.
- Base/main: 0032b9b6a2bd5801e047a15c964c8cefe74dd6c5.
- Backend PR #21 snapshot: ba022a557e3a947a53a2f13a774e2c7eaab0e404.
- Adapter PR #28 snapshot: b540b9473f7715d7bec47665643f5571a37f1ec1.
- Frontend PR #23 snapshot: cc837c66c521cf660edffdcc63d7af2f5f0e1ea0, including PR #20.
- Documentation and CI PR #32 snapshot: 2da3b767a7079ad7448746fc9ff8b9072fcc2e81.
- [Combined workflow run 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876): **150/150 passed, 0 failed, 0 skipped**. JSX bundling, frontend ESLint, backend/shared syntax and all combined test groups succeeded.
- PR #36 was a temporary QA artifact and was closed unmerged. This result is neither a main-branch result nor the current PR #32 head after this documentation refresh.

The 150 passing tests establish that the candidate's included code and consolidated test path ran successfully. They do **not** clear the findings below. In particular, Account 5 explicitly found that the cross-manager replay authorization, three adapter cases and retention compaction were not covered by that run.

## Account 5 final QA findings

There are **two P1 findings and five P2 findings** in the final QA report. They remain release blockers.

### P1 — completed approval replay does not re-authorize the requesting manager

On PR #21 head ba022a557e3a947a53a2f13a774e2c7eaab0e404, a completed operation is reserved by Jira site, target project and cluster. Manager B can submit the same intent after Manager A completed it. The resolver returns the stored issue key, browse URL and assignment/link details without verifying that Manager B can browse the target issue in B's current Jira permission context. Issue-level security can therefore disclose a result to a manager who can see the source cluster but not the target issue.

Required correction:

- Keep the shared site/project/cluster reservation key for duplicate prevention.
- Read/check the target issue in the current requesting manager's Jira context before replaying any issue-specific details.
- On 403 or 404, return a redacted already-processed response with no issue key, URL, assignment/link data or other issue-specific details. Fail closed on other visibility-check errors.
- Add a regression in which Manager A completes the operation and Manager B receives 403 on the target-issue read. Cover other replay/conflict paths that can expose stored issue details.
- Rerun the backend, adapter and complete integrated suites after the fix.

### P1 — authenticated Forge lint, deployment and independent Jira acceptance remain unverified

PR #34 is still draft at head 1d98df45137b1cb10fc8297d70edeb15e874b639, based on PR #21 head ba022a557e3a947a53a2f13a774e2c7eaab0e404. Its successful [platform workflow run 50778821692](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778821692) completed structural manifest validation and the application test step. The PR reports 105/105 application tests on that validation. However, the step named "Validate manifest with authenticated Forge CLI" was **skipped**, as was the enforcement step, because FORGE_EMAIL and FORGE_API_TOKEN were not configured.

Structural validation is not authenticated Forge lint. No authenticated lint, Forge deployment, independent Jira installation or live Jira read/write/security/recovery acceptance is evidenced.

Required correction:

- Configure the protected Atlassian CLI credentials for the registered app.
- Run authenticated Forge CLI lint against the actual registered app manifest.
- Deploy the existing app to a non-production environment.
- Install it on an independent Jira Cloud test site.
- Verify entity registration, granted storage permission, current-user Jira reads/writes, issue-level security and recovery behavior.
- Only then update the external installation and release status.

### P2 — duplicate Jira issue keys across paginated search pages

PR #28 currently appends search-page records without deduplicating by Jira issue key. Overlapping pages can pass the same key twice to the engine, whose unique-key assertion then aborts analysis.

Required correction: deduplicate by issue key before analysis. If records with the same key conflict in material fields, fail closed by marking the source incomplete and emitting a warning. Add overlapping-page and conflicting-record regressions.

### P2 — active-work queries retrieve unused descriptions

The adapter's shared issue field list includes description for active-work queries even though unresolved and overdue workload counts do not use it.

Required correction: define per-source field lists, omit description from active-work searches and add a request assertion. Retain descriptions only for sources whose analysis uses them.

### P2 — directional link retry preflight ignores orientation

The current already-linked check can accept a reverse directional relationship based on counterpart key and link-type name alone. It can therefore suppress the requested engineering-outward/customer-inward link.

Required correction: compare both endpoints and direction against the exact requested payload. Add a reverse-link regression and retain idempotency coverage for an exact-orientation match.

### P2 — detailed completed approval records are retained indefinitely

Completed approval entities currently retain saved intent, account identifiers, issue key/URL, assignment/link results and execution-pack details indefinitely.

Proposed policy, subject to project and data-owner approval:

- Retain detailed saved intent and issue-specific fields for no more than **90 days after the operation reaches a terminal completed state**.
- After 90 days, compact the record to a durable tombstone containing the minimum operation identity and terminal state needed to reject another create for the same site/project/cluster operation.
- Keep the deduplication tombstone durable and without a short TTL. Do not delete it merely because the detailed fields reach their retention date.
- Add a regression proving a compacted tombstone still prevents another Jira issue from being created.
- Obtain explicit approval for the 90-day detail-retention period and the tombstone's final lifetime before implementation or release.

This is a proposal, not an implemented retention policy. Current completed records remain detailed and indefinite.

### P2 — PR #28 remains stacked on an obsolete backend head

PR #28 head b540b9473f7715d7bec47665643f5571a37f1ec1 is based on old PR #21 head dd9c1da4b70025c3725b1b478b58cb34e45d8a02. Current PR #21 head is ba022a557e3a947a53a2f13a774e2c7eaab0e404. GitHub reports PR #28 as not mergeable, two commits ahead and one behind the current backend.

Required correction: rebase PR #28 onto the final reviewed backend head, preserve its five-file adapter delta and actual-adapter resolver tests, fix the three adapter findings above, and rerun application and contract workflows on the new exact head. The earlier 115/115 and 9/9 runs do not verify the rebased branch.

## Consolidated CI workflow

PR #32's .github/workflows/app-module-tests.yml remains the one application workflow for the integrated feature set. It includes:

- Node.js 26 and the Forge UI JSX bundle check.
- ESLint 10.17.0 against the frontend JSX when the source and configuration are present.
- Syntax checks for frontend helpers, ESLint configuration, shared modules, resolver and Jira adapter.
- Shared contract, engine, fixture, resolver and Jira adapter tests.
- All three frontend regressions: approval-validation.test.mjs, approval-results.test.mjs and execution-pack.test.mjs.
- README and docs path filters.

The test files are conditionally added when present. The 74-test PR #32 docs-branch run therefore skipped the missing frontend checks. The temporary candidate's 150/150 run confirms the consolidated workflow runs ESLint and the three frontend test files when the integrated source is present. The duplicate contract and engine workflow files were removed only after their test groups were retained and exercised in this consolidated workflow. Do not remove or split these test groups again without a passing replacement run.

## Final QA and release gate

Account 5's final verdict is **FAIL**, not pending and not PASS WITH LIMITATIONS. The candidate passed its 150 automated tests, but the replay authorization, adapter correctness, retention and Forge/live Jira requirements remain open. The project is not ready for judge installation or final submission.

Do not claim judge readiness until both P1 findings are resolved and retested, the P2 code and integration findings are fixed or explicitly accepted, the 90-day retention proposal is approved, PR #28 is rebased and retested, the final integrated application workflow passes on main, and authenticated Forge plus independent Jira live acceptance are verified.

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

- [ ] Resolve and retest the P1 completed-approval replay authorization finding.
- [ ] Complete authenticated Forge CLI lint, deployment and independent Jira installation/live acceptance.
- [ ] Fix or explicitly accept the three P2 adapter findings and the PR #28 stale-base dependency; rebase and retest PR #28.
- [ ] Obtain project and data-owner approval for the proposed 90-day detail-retention policy and durable tombstone; implement and test compaction before release.
- [ ] Rebase and integrate PR #23 after backend and adapter work. PR #23 contains PR #20, so do not integrate PR #20 separately.
- [ ] Keep PR #32 as the preferred documentation and consolidated CI path. Do not merge PR #22 as a separate copy.
- [ ] Run the final combined application workflow on main, including frontend ESLint and all three frontend regression tests.
- [ ] Obtain a new QA verdict for the exact final integrated main head. The existing verdict on temporary candidate 407aab5e85d92404c98f6201872aa07f8748e541 is FAIL.
- [ ] Integrate and verify the original Forge scaffold, manifest and package lock.
- [ ] Verify external Sharing and a real production installation link on an independent Jira site.
- [ ] Complete live Jira read, approved issue creation, assignment, linking, issue-security replay and recovery acceptance.
- [ ] Record the actual application demo and publish the public YouTube video under five minutes.
- [ ] Complete the Devpost entry and verify that it is submitted.

See [the submission checklist](SUBMISSION_CHECKLIST.md), [judge setup](JUDGE_SETUP.md) and [demo storyboard](DEMO_STORYBOARD.md).

## Integration order

1. Resolve the P1 completed-approval replay authorization issue on PR #21. Add the current-user permission preflight and cross-manager 403 regression. Freeze the backend only after its application and contract workflows pass.
2. Resolve the completed-record retention design with an explicit project/data-owner decision. The proposed approach is 90 days for detailed fields followed by a durable operation-identity/terminal-state tombstone. Add the duplicate-prevention regression.
3. Rebase PR #28 onto the final reviewed PR #21 head. Keep its five-file delta and actual-adapter resolver tests, fix all three adapter P2 findings and rerun both application and contract workflows.
4. Rebase PR #23 onto the integrated backend and adapter work. It contains PR #20, so PR #20 is not a separate merge step.
5. Keep PR #34 stacked on the final backend until the base is frozen. Run authenticated Forge lint, then deploy to a non-production environment and complete independent Jira installation/live acceptance. Its current successful structural workflow skipped authenticated lint.
6. Retain PR #32 as the preferred documentation and consolidated CI path. Do not merge PR #22 separately. Keep the single application workflow with frontend ESLint, all three frontend regression tests and shared backend/contract checks.
7. Run the final combined workflow on main and obtain a new Account 5 verdict for that exact main commit. The temporary 407aab5 candidate's 150/150 result was a PASS for automated checks only; Account 5's release verdict was FAIL.
8. Complete production deployment, external sharing, verified installation link, live Jira acceptance, public video and Devpost submission.

No pull request is merged automatically by this register.


1. Fix the P1 completed-approval replay authorization on PR #21, add the cross-manager 403 regression, and rerun Application and Shared contract workflows on the new exact head.
2. Rebase PR #28 onto that cleared PR #21 head, preserve its five-file adapter delta and actual-adapter integration regressions, address the three adapter P2 findings, and rerun both workflows on the new exact head. Resolve the PR #21 completed-record retention P2 with a tombstone design and product/data-owner decision.
3. Rebase PR #23 onto the integrated backend and adapter main, then integrate its frontend validation and result/recovery UI. PR #23 includes PR #20, so do not integrate PR #20 separately.
4. Integrate PR #32's consolidated documentation and common CI workflow. PR #22 is superseded by PR #32 and should be closed only after PR #32 is accepted.
5. Run the final combined workflow on main and obtain Account 5's final QA verdict for that exact candidate.
6. Recover and integrate the original Forge scaffold, validate, deploy and share the existing app.
7. Run live Jira acceptance, record the real app demo, and complete the Devpost entry.

No pull request is merged automatically by this register.
