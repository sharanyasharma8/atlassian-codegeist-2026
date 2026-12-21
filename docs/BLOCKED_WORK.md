# Release blockers and integration register

**Status date:** December 21, 2026

**Release status:** Not ready for judge installation or final submission.

This register separates repository implementation, branch CI, independent QA, Forge deployment, live Jira acceptance and Devpost deliverables. Passing one level does not prove the next level.

## Accepted main baseline

- Current `main`: `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`.
- Accepted-main application run: [50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752), **74/74 tests passed, 0 failed**.
- This is the accepted main baseline, including PR #25's fixture analysis against independent ground truth. It does not include the open approval, adapter and frontend result changes.
- The latest completed PR #32 common-workflow run was [50776505885](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776505885) on source head `b7667acb33f07a6a565881504396f132ae6aa0dd`: **74/74 tests, 0 failed**. This validates the common workflow on the accepted-main source baseline. The frontend lint and regression tests were conditionally skipped because their feature files are not present on this main-based documentation branch. It is not a combined feature-branch integration run.

## Current feature pull requests

| PR | Current head | Latest verified workflow result | Integration state |
|---|---|---|---|
| #21 Approval reservation and recovery | `dd9c1da4b70025c3725b1b478b58cb34e45d8a02` | [50771613697](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771613697), 103/103 application tests; [50771613724](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771613724), 9/9 contract tests | Open, targets main |
| #28 Jira adapter hardening | `b540b9473f7715d7bec47665643f5571a37f1ec1` | [50775506684](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50775506684), 115/115 application tests; [50775506760](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50775506760), 9/9 contract tests | Open and mergeable. Rebased on the current PR #21 head. Exact diff against PR #21 is five files. |
| #23 Frontend approval and result/recovery UI | `cc837c66c521cf660edffdcc63d7af2f5f0e1ea0` | [50771301433](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771301433), 106/106 application tests; [50771301409](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771301409), 9/9 contract tests | Open and draft. Must be rebased onto the integrated backend and adapter work. Includes every commit currently in PR #20. |
| #20 Frontend approval validation | `bc18b59deac3abd3659669d1ab550fbd6d3129b2` | Its changes are included in PR #23's commit history and test workflow. | Superseded for integration purposes by PR #23. Do not merge #20 separately if #23 is integrated. |

PR #28 is no longer on the old adapter base and is no longer unmergeable. Its current base is PR #21 head `dd9c1da4b70025c3725b1b478b58cb34e45d8a02`. The current PR #28 head is `b540b9473f7715d7bec47665643f5571a37f1ec1`; it preserves the five-file adapter delta and passes 115/115 application and 9/9 contract tests.

PR #23 contains all seven commits from PR #20, including frontend approval validation and single-submission protection. PR #23 also adds approval result, intent conflict, reconciliation and execution-pack UI. Use PR #23 as the frontend integration path and do not integrate PR #20 as a second copy.

These are separate branch results. Do not add them together or publish them as the final integrated test total. A combined application workflow on main is still required after integration.

## Common CI workflow

PR #32 updates `.github/workflows/app-module-tests.yml` to preserve the frontend checks from PR #23 while retaining the documentation path filters from the earlier documentation work.

The common workflow includes:

- Node.js 26 and a Forge UI JSX bundle check.
- ESLint 10.17.0 for undefined-variable checks when the frontend source and config are present.
- Syntax checks for `approval-validation.mjs`, `approval-results.mjs`, `execution-pack.mjs` and the ESLint config when present.
- Shared contract, engine, fixture, resolver and Jira adapter tests.
- Conditional test entries for all three frontend regression files: `approval-validation.test.mjs`, `approval-results.test.mjs` and `execution-pack.test.mjs`.
- README and docs path filters so documentation changes also run the application workflow.

The frontend lint and test entries are conditional while their source files are absent from the current main-based documentation branch. Once PR #23's frontend source is integrated, these checks execute. The exact PR #32 baseline run does not validate feature code that is not present in its checkout.

## QA dependency

Account 5's final QA verdict has not been found in the reviewed PR #22 discussion. A request for an explicit verdict has been posted on PR #22.

The final verdict must identify the exact integrated candidate reviewed, the test and acceptance coverage, pass/fail result, defects, limitations and whether QA approves judge readiness. Until then, do not publish a completed QA or release status.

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
- Test assignment and partial-link retry without creating a second issue.
- Test an ambiguous create result and duplicate marker case. Ordinary create retry must remain blocked until manual reconciliation.
- Verify the `efo-approval` Custom Entity Store, conditional transactions and lease recovery on Forge.

No deployment, installation or live Jira read/write/recovery test is claimed.

## Performance verification

The Jira API request-count audit on PR #28 is a bounded control-flow/request-count analysis, not an observed latency benchmark. Live Forge invocation timings and Jira tenant traces are unavailable. Measure dashboard analysis and approval operations on the deployed test app before claiming that worst-case operations fit the Forge invocation limit.

## Submission materials

- [ ] Final Account 5 QA verdict received and recorded.
- [ ] Final integrated application workflow passes on main.
- [ ] Original Forge scaffold, manifest and package lock integrated.
- [ ] Forge lint/validation and production deployment verified.
- [ ] External Sharing enabled and installation link tested on an independent Jira site.
- [ ] Live Jira read, issue creation, assignment, linking and recovery acceptance passed.
- [ ] Judge setup instructions match the deployed manifest and actual permissions.
- [ ] Public YouTube video recorded in the actual app and checked to be shorter than five minutes.
- [ ] Devpost description, Forge explanation, category and any applicable bonus selection reviewed.
- [ ] Devpost confirms the entry is submitted.

See [the submission checklist](SUBMISSION_CHECKLIST.md), [judge setup](JUDGE_SETUP.md) and [demo storyboard](DEMO_STORYBOARD.md).

## Integration order

1. Integrate PR #21 approval reservation and recovery.
2. Integrate PR #28, which is already rebased on PR #21 and passes 115/115 application plus 9/9 contract tests. Preserve its exact five-file scope.
3. Rebase PR #23 onto the integrated backend and adapter main, then integrate its frontend validation and result/recovery UI. PR #23 includes PR #20, so do not integrate PR #20 separately.
4. Integrate PR #32's consolidated documentation and common CI workflow after reviewing the final workflow path filters and frontend checks. PR #22 is superseded by PR #32 and should be closed only after PR #32 is accepted.
5. Run the final common workflow on main and obtain Account 5's QA verdict for that exact integrated candidate.
6. Recover and integrate the original Forge scaffold, validate, deploy and share the existing app.
7. Run live Jira acceptance, record the real app demo, and complete the Devpost entry.

No pull request is merged automatically by this register.
