# Release blockers and integration register

**Status date:** December 21, 2026

**Release status:** Not ready for judge installation or final submission.

This register separates repository implementation, branch CI, independent QA, Forge deployment, live Jira acceptance and Devpost deliverables. Passing CI does not override an open security or robustness finding.

## Accepted main baseline

- Current `main`: `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`.
- Accepted-main application run: [50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752), **74/74 tests passed, 0 failed**.
- This is the accepted main baseline, including PR #25's fixture analysis against independent ground truth. It does not include the open approval, adapter and frontend result changes.
- PR #32 common-workflow run [50776662993](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776662993) on source head `38b1205196293a8e4e70c5e6088a7f53c3d411fd` passed **74/74 tests, 0 failed**. It validates the common workflow on the accepted-main source baseline. The frontend lint and regression checks were present but conditionally skipped because the frontend feature files are not present on this main-based documentation checkout. It does not validate the combined application.

## Current feature pull requests

| PR | Current head | Latest verified workflow result | Integration state |
|---|---|---|---|
| #21 Approval reservation and recovery | `ba022a557e3a947a53a2f13a774e2c7eaab0e404` | [50776844402](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776844402), 106/106 application tests; [50776844434](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776844434), 9/9 contract tests | Open, targets main. Account 5 has reported an unresolved P1 completed-approval replay authorization finding on this head. |
| #28 Jira adapter hardening | `b540b9473f7715d7bec47665643f5571a37f1ec1` | [50775506684](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50775506684), 115/115 application tests; [50775506760](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50775506760), 9/9 contract tests | Open. Based on older PR #21 head `dd9c1da4...`; current PR #21 is `ba022a557...`. GitHub reports PR #28 dirty, 2 commits ahead and 1 behind current PR #21. Five-file delta remains; rebase, address all three P2 adapter findings and rerun both workflows. |
| #23 Frontend approval and result/recovery UI | `cc837c66c521cf660edffdcc63d7af2f5f0e1ea0` | [50771301433](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771301433), 106/106 application tests; [50771301409](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771301409), 9/9 contract tests | Open and draft. Must be rebased onto the integrated and QA-cleared backend and adapter work. Includes all seven commits currently in PR #20. |
| #20 Frontend approval validation | `bc18b59deac3abd3659669d1ab550fbd6d3129b2` | Included in PR #23's commit history and frontend test workflow. | Superseded for integration purposes by PR #23. Do not merge separately if #23 is integrated. |

Branch results are exact-head evidence only. Do not add their counts together or present them as the final integrated test total. PR #28's 115/115 and 9/9 results are still valid for head `b540b947...`, but that head is no longer based on the latest PR #21 commit and is not mergeable against the current backend until rebased.

## Account 5 QA findings

Account 5 has reported one P1 security finding and four P2 findings across the current backend and adapter branches. These are open release blockers, not a final QA approval verdict.

### P1 — completed approval replay does not re-authorize the requesting user

On PR #21 head `ba022a557e3a947a53a2f13a774e2c7eaab0e404`, a completed approval record is keyed by Jira site, target project and cluster. When Manager B submits the same approval intent after Manager A completed it, the resolver returns the stored operation result without checking that the target issue is visible to Manager B in the current user's Jira context.

This can disclose the target issue key, browse URL, assignment/link state and other issue-specific result data when Manager B can see the source cluster and target project but cannot browse the created issue due to issue-level security.

Required correction:

- Preserve the site/project/cluster reservation key so duplicate prevention remains shared across managers.
- Before returning issue-specific details for a completed replay, read the target issue in the requesting user's Jira context.
- If the read is denied, return a redacted already-processed response with no issue key, browse URL, assignment/link result or other issue-specific details.
- Add a regression where Manager A completes approval, Manager B repeats the intent, and Jira returns 403 for B's target-issue read. Cover pending/conflict replay paths that can also expose saved issue data.

PR #21's 106/106 and 9/9 test runs do not cover this reported finding.

### P2 — duplicate issue keys across JQL pages can abort analysis

On PR #28 head `b540b947...`, `searchIssues` appends every page result without deduplicating by Jira issue key. If overlapping pages return the same key, the engine's unique-key assertion throws and can abort analysis.

Required correction:

- Deduplicate issue records by Jira issue key before calling the engine.
- If duplicate records conflict in material fields, mark the source incomplete and emit a warning rather than returning a false successful zero/complete result.
- Add an adapter regression with the same issue key returned on two pages and prove it cannot produce a false uncovered classification.

### P2 — active-work retrieval requests unused descriptions

The current adapter uses one shared `ISSUE_FIELDS` list for customer, engineering, history and active-work searches. Active-work descriptions are not used to calculate unresolved or overdue assigned-work counts.

Required correction:

- Support per-source field sets.
- Omit description from the active-work query while retaining text fields for customer, engineering and historical data where they are used.
- Add an adapter request assertion for the active-work field list.

The current PR #28 115/115 and 9/9 runs predate these findings and do not cover them.

### P2 — directional link retry preflight can accept a reverse link

On PR #28 head `b540b947...`, the `linkCustomerIssues` already-linked predicate compares the linked counterpart key and link type name but ignores inward/outward direction. With a directional link type, an existing reverse relationship can be reported as success and suppress the intended engineering-outward/customer-inward link creation.

Required correction:

- Compare both issue endpoints and orientation to the exact write request.
- A reverse directional relationship must not be treated as the requested link.
- Add a regression with the reverse relationship present and prove the intended direction is still created.
- Keep the existing idempotent retry test for an exact-orientation match.

### P2 — completed approval records retain full details indefinitely

On PR #21, completed Custom Entity Store records retain the full saved intent, account identifiers, issue key/URL, assignment/link results and execution-pack details indefinitely. This exceeds the data needed for permanent duplicate prevention.

Required correction and decision:

- Define a retention period for detailed fields.
- Compact completed operations to a durable deduplication tombstone containing the operation identity and terminal state.
- Keep the tombstone long enough to guarantee a repeated approval cannot create another Jira issue.
- Do not solve this by adding a short TTL to the entire approval record.
- Add a regression proving that a compacted tombstone still prevents duplicate creation.
- Obtain an explicit product/data-owner decision on the detailed-field retention period before release.

## Common CI workflow

PR #32 updates `.github/workflows/app-module-tests.yml` to preserve the frontend checks from PR #23 and retain README/docs path filters.

The common workflow includes:

- Node.js 26 and the Forge UI JSX bundle check.
- ESLint 10.17.0 for undefined-variable checks when frontend source/config are present.
- Syntax checks for the three frontend helpers and ESLint config when present.
- Shared contract, engine, fixture, resolver and Jira adapter tests.
- Conditional test entries for `approval-validation.test.mjs`, `approval-results.test.mjs` and `execution-pack.test.mjs`.
- README and docs path filters.

The frontend checks are conditional while their files are absent from the main-based PR #32 checkout. Once PR #23's source is integrated, those checks will execute. The PR #32 74-test run is not evidence of the combined application.

## Final QA dependency

Account 5 has supplied one P1 and four P2 findings above but has not issued a final QA approval verdict for the integrated candidate. The final verdict must identify the exact integrated main commit, the tests and live acceptance coverage, pass/fail result, known limitations and whether QA approves judge readiness.

Do not publish a completed QA or release status until the P1 and all four P2 findings have been resolved or explicitly accepted by the product/data owner where applicable, retested, the live Jira security, adapter correctness and retention acceptance checks have passed, and Account 5 signs off on the exact integrated main head.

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

- [ ] Account 5 clears the P1 replay-authorization finding and all four P2 findings, including data retention and directional link correctness.
- [ ] Account 5 issues a final QA verdict for the exact integrated candidate.
- [ ] Final integrated application workflow passes on main.
- [ ] Original Forge scaffold, manifest and package lock integrated.
- [ ] Forge lint/validation and production deployment verified.
- [ ] External Sharing enabled and installation link tested on an independent Jira site.
- [ ] Live Jira read, issue creation, assignment, linking, issue-security replay and recovery acceptance passed.
- [ ] Judge setup instructions match the deployed manifest and actual permissions.
- [ ] Public YouTube video recorded in the actual app and checked to be shorter than five minutes.
- [ ] Devpost description, Forge explanation, category and any applicable bonus selection reviewed.
- [ ] Devpost confirms the entry is submitted.

See [the submission checklist](SUBMISSION_CHECKLIST.md), [judge setup](JUDGE_SETUP.md) and [demo storyboard](DEMO_STORYBOARD.md).

## Integration order

1. Fix the P1 completed-approval replay authorization on PR #21, add the cross-manager 403 regression, and rerun Application and Shared contract workflows on the new exact head.
2. Rebase PR #28 onto that cleared PR #21 head, preserve its five-file adapter delta and actual-adapter integration regressions, address the three adapter P2 findings, and rerun both workflows on the new exact head. Resolve the PR #21 completed-record retention P2 with a tombstone design and product/data-owner decision.
3. Rebase PR #23 onto the integrated backend and adapter main, then integrate its frontend validation and result/recovery UI. PR #23 includes PR #20, so do not integrate PR #20 separately.
4. Integrate PR #32's consolidated documentation and common CI workflow. PR #22 is superseded by PR #32 and should be closed only after PR #32 is accepted.
5. Run the final combined workflow on main and obtain Account 5's final QA verdict for that exact candidate.
6. Recover and integrate the original Forge scaffold, validate, deploy and share the existing app.
7. Run live Jira acceptance, record the real app demo, and complete the Devpost entry.

No pull request is merged automatically by this register.
