# Release blockers and integration register

**Status date:** December 21, 2026

**Release status:** Not ready for judge installation or final submission.

This register separates repository implementation, branch CI, independent QA, Forge deployment, live Jira acceptance and Devpost deliverables. Passing CI does not override an open security or robustness finding.

## Evidence ledger

Test counts are exact-head evidence. Do not add them together or present them as one cumulative total.

### Accepted main baseline

- Main commit: `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`.
- [Run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752): **74/74 passed, 0 failed**.
- This is the accepted-main application baseline. It does not include the open backend, adapter and frontend feature changes.

### Independent feature branch CI

| PR | Current exact head | Latest independent CI | State |
|---|---|---|---|
| #21 approval backend | `ba022a557e3a947a53a2f13a774e2c7eaab0e404` | [50776844402](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776844402): 106/106 application; [50776844434](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776844434): 9/9 contract | Open. Completed-approval replay P1 remains. Detailed completed-record retention remains unresolved. |
| #28 Jira adapter | `d5bcc289d2480d2fd789bd565203023e29c8185c` | [50787139936](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787139936): 118/118 application; [50787140321](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787140321): 9/9 contract | Open and not mergeable. Base still points to old PR #21 head `dd9c1da4b70025c3725b1b478b58cb34e45d8a02`, not current backend `ba022a557e3a947a53a2f13a774e2c7eaab0e404`. Rebase and rerun. |
| #23 frontend | `5b1f071f04c0b58025e184566b43c4a5eb085d79` | [50786512205](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50786512205): 108/108 application; [50786512105](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50786512105): 9/9 contract | Open and draft. JSX, frontend ESLint and all three frontend regression files passed. Includes PR #20. Backend redaction authorization remains a separate dependency. |

PR #28's latest head is four commits beyond the older `b540b9473f7715d7bec47665643f5571a37f1ec1` adapter snapshot included in the temporary QA candidate. The latest PR #28 code now includes:
- issue-key deduplication across search pages, with conflicting duplicate records excluded and the project marked incomplete;
- a per-source active-work field list limited to `assignee`, `status`, `resolution` and `duedate`;
- exact engineering-outward/customer-inward relationship matching, including a reverse-direction regression.

The latest PR #28 test tree contains targeted coverage for identical and conflicting duplicate issue keys, the active-work request field list and reverse directional-link retry. Those tests passed in run 50787139936. These are improvements after the temporary QA candidate, not an Account 5 clearance. Account 5 must review the rebased exact head.

### PR #32 docs and consolidated workflow

- PR #32 is the preferred release documentation and application workflow path. Current head: `6544483e992b4494ef96f073fe9d3e9a8be91b6b`.
- [Run 50787121286](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787121286) passed **74/74 tests, 0 failed, 0 skipped** on the docs-only PR #32 checkout.
- The docs-only checkout lacks frontend source/configuration. The conditional JSX build, ESLint and three frontend test inclusions therefore do not execute there. The workflow retains these steps, and the temporary integrated candidate below exercised them successfully.
- The consolidated workflow retains Node.js 26, JSX bundling, ESLint 10.17.0, shared/backend syntax checks, contract, engine, fixture, resolver, adapter and all three frontend regression test files, plus README/docs path triggers.
- The standalone contract and engine workflow files were removed only after their test groups were included in this consolidated workflow and the integrated candidate executed the replacement.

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

This 150-test result belongs only to candidate `407aab5`. It is not the 74-test accepted-main baseline, not the sum of separate feature branch runs, and not the current PR #28/#23 heads or main. It used PR #28's earlier `b540b947...` snapshot; it did not execute the later PR #28 deduplication, active-work field minimization and direction-specific retry changes. The passing tests did not clear the security or adapter findings.

## Account 5 final QA findings and subsequent code progress

The final FAIL report identified **two P1 findings and five P2 findings**. The final verdict remains in force for candidate `407aab5`. No new Account 5 verdict has been issued for the newer PR #28 and PR #23 heads.

### P1 — completed approval replay does not re-authorize the requesting manager

The completed operation is reserved by Jira site, target project and cluster. Manager B can submit the same intent after Manager A completed it. PR #21's current resolver still returns stored issue-specific data without verifying target issue visibility in Manager B's Jira permission context. This can disclose issue key, browse URL and assignment/link results under issue-level security.

Required:
- Preserve the global site/project/cluster reservation key.
- Read/check the target issue in the requesting manager's current Jira context before returning saved issue details.
- On 403/404, return a minimal redacted already-processed response without issue key, URL, assignment/link data or execution-pack content. Fail closed on other inconclusive errors.
- Add the cross-manager regression and test conflict/pending replay paths that can expose saved details.

PR #23's latest frontend now safely renders a redacted response, but PR #21 has not implemented the backend visibility preflight. The frontend change does not close this P1.

### P1 — authenticated Forge lint, deployment and independent Jira acceptance remain unverified

PR #34 latest head is `3e1b5aad4fd786bed34330de29ac5af07e417358`, based on PR #21 head `ba022a557e3a947a53a2f13a774e2c7eaab0e404`. Its successful [platform workflow 50786240549](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50786240549) passed structural manifest validation and **105/105 application tests**. The step "Validate manifest with authenticated Forge CLI" and its enforcement step were **skipped** because `FORGE_EMAIL` and `FORGE_API_TOKEN` were not configured.

No authenticated Forge lint, deployment, independent Jira installation or live Jira read/write/permission/recovery acceptance is evidenced. The successful structural workflow is not authenticated lint or deployment evidence.

### P2 — duplicate Jira issue keys across search pages

Account 5 found overlapping page results could reach the engine twice and abort analysis. The latest PR #28 head now deduplicates identical issue keys and excludes conflicting records while marking the source incomplete. Regression coverage was added for identical and conflicting duplicates in `src/resolvers/core.test.mjs`; the latest 118-test application run passed. This is not yet independently QA-cleared because the update post-dates candidate `407aab5` and the branch still needs rebase/review.

### P2 — active-work search requests unnecessary descriptions

Account 5 found the active-work request used the shared field list, including description. The latest PR #28 head now requests only `assignee`, `status`, `resolution` and `duedate` for active-work. The resolver integration test asserts the exact field list and that description is absent. This post-candidate correction passed in run 50787139936; Account 5 re-review remains outstanding.

### P2 — directional link retry preflight ignores direction

Account 5 found a reverse relationship could be reported as already linked. The latest PR #28 head now compares exact engineering-outward/customer-inward orientation. `src/jira/adapter-core.test.mjs` includes a reverse-direction regression, which passed in the latest 118-test application run. Account 5 re-review remains outstanding.

### P2 — detailed completed approval records are retained indefinitely

Completed records currently retain detailed saved intent, account identifiers, issue key/URL, assignment/link results and execution-pack details indefinitely. Proposed policy, subject to project and data-owner approval:
- Retain detailed saved intent and issue-specific fields for up to **90 days after terminal completion**.
- Then compact to a durable tombstone containing the minimum operation identity and terminal state needed to prevent another create for the same site/project/cluster operation.
- Do not apply a short TTL to the whole record or delete the tombstone at the detail-retention boundary.
- Add a regression proving the compacted tombstone still blocks duplicate issue creation.
- Obtain explicit project and data-owner approval for the 90-day detail period and the tombstone's final lifetime.

This is a proposal only. Current storage has not implemented the policy or tombstone.

### P2 — PR #28 remains based on an obsolete PR #21 head

PR #28 latest head `d5bcc289d2480d2fd789bd565203023e29c8185c` is still based on old PR #21 head `dd9c1da4b70025c3725b1b478b58cb34e45d8a02`; current PR #21 is `ba022a557e3a947a53a2f13a774e2c7eaab0e404`. GitHub reports PR #28 not mergeable. Rebase the five-file adapter delta and its tests onto the final backend head, then rerun application and contract CI and request Account 5 re-review. The latest pre-rebase runs are 118/118 and 9/9 only for the old-base head.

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

- [ ] Resolve the P1 completed-approval replay authorization issue and add the cross-manager denied-read regression.
- [ ] Complete authenticated Forge CLI lint, non-production deployment, independent Jira installation and live permission/storage/recovery acceptance.
- [ ] Rebase PR #28 onto the final reviewed PR #21 head. Preserve the five-file delta, keep the new duplicate-key, active-work-field and direction regressions, and rerun application and contract CI.
- [ ] Obtain Account 5 re-review of the latest PR #28 adapter changes. The 118/118 and 9/9 branch runs are not a QA signoff.
- [ ] Obtain project and data-owner approval for the proposed 90-day detailed-field retention policy and durable tombstone. Implement compaction and test that the tombstone still prevents duplicate creation.
- [ ] Rebase and integrate PR #23 after backend/adapter work. PR #23 contains PR #20; do not integrate PR #20 separately.
- [ ] Retain PR #32 as the preferred documentation and consolidated CI path. Do not merge PR #22 as a separate copy.
- [ ] Run the final common application workflow on main, with frontend ESLint and all three frontend regression files.
- [ ] Obtain a new Account 5 verdict on the exact final integrated main head. The verdict on temporary candidate `407aab5e85d92404c98f6201872aa07f8748e541` is FAIL.
- [ ] Integrate and verify the original Forge scaffold and manifest/package configuration.
- [ ] Verify external sharing and a real installation link through an independent Jira Cloud site.
- [ ] Complete live Jira read, issue creation, assignment, linking, issue-security replay and recovery acceptance.
- [ ] Record and publish the actual application demo video under five minutes.
- [ ] Complete Devpost fields and verify the entry is submitted.

See [the submission checklist](SUBMISSION_CHECKLIST.md), [judge setup](JUDGE_SETUP.md) and [demo storyboard](DEMO_STORYBOARD.md).

## Integration order

1. Resolve PR #21's completed-approval visibility P1. Keep global duplicate prevention, add the current-user target issue read and redacted response, and rerun backend tests.
2. Obtain project and data-owner approval for the 90-day detailed-field retention proposal and durable tombstone design. Implement it and add the no-duplicate-create regression.
3. Rebase PR #28 onto the final reviewed PR #21 head. Preserve its adapter changes and actual-adapter resolver tests, rerun the 118-test application and 9-test contract suites on the rebased exact head, then obtain Account 5 re-review.
4. Rebase/integrate PR #23 after backend and adapter work. It contains PR #20; do not integrate #20 separately.
5. Keep PR #34 stacked until the backend head is frozen. Run authenticated Forge CLI lint using protected credentials, then deploy to a non-production environment and complete independent Jira live acceptance. Its current successful structural-validation workflow skipped authenticated lint.
6. Retain PR #32 as the preferred documentation and consolidated CI path. Do not merge PR #22 separately. Keep frontend ESLint and all three frontend regression files in the common workflow.
7. Run the final combined workflow on main and obtain a new Account 5 verdict for that exact commit. The previous temporary candidate `407aab5` received a FAIL verdict despite passing 150/150 tests.
8. Complete production deployment, external sharing, verified installation link, live Jira acceptance, public demo video and Devpost submission.

No pull request is merged automatically by this register.

