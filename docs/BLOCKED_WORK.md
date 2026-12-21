# Release blockers and integration register

**Status date:** December 21, 2026

**Release status:** Not ready for judge installation or final submission.

This register separates repository implementation, branch CI, independent QA, Forge deployment, live Jira acceptance and Devpost deliverables. Passing one level does not prove the next level.

## Accepted main baseline

- Current `main`: `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`.
- Latest accepted-main application run: [50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752), **74/74 tests passed, 0 failed**.
- This is the accepted main baseline, including PR #25's fixture analysis against independent ground truth. It does not include the open approval and UI result changes.
- PR #22's docs-only head also passed its path-triggered application workflow at [50771004379](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771004379), **74/74**. That run still tests the 74-test application tree from its base; it is not a combined feature-branch integration run.

## Current feature pull requests

| PR | Current head | Latest verified workflow result | Integration state |
|---|---|---|---|
| #20 Frontend approval validation | `bc18b59deac3abd3659669d1ab550fbd6d3129b2` | [50645900171](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50645900171), 77/77 application tests | Open, targets main |
| #21 Approval reservation and recovery | `dd9c1da4b70025c3725b1b478b58cb34e45d8a02` | [50771613697](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771613697), 103/103 application tests; [50771613724](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771613724), 9/9 contract tests | Open, targets main |
| #23 Approval result and recovery UI | `cc837c66c521cf660edffdcc63d7af2f5f0e1ea0` | [50771301433](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771301433), 106/106 application tests; [50771301409](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771301409), 9/9 contract tests | Open and draft, targets main; must be rebased after backend and adapter integration |
| #28 Jira adapter hardening | `7394487f09d393b25f52db375a79372234362401` | [50663324802](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50663324802), 103/103 application tests; [50663324689](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50663324689), 9/9 contract tests | Open, stacked on an older PR #21 head; GitHub reports it unmergeable. Rebase and rerun required |

These are separate exact-head runs. Do not add the counts together or present them as the final integrated test total. PR #28's result is useful evidence for its recorded head, but it is not current integration evidence after PR #21 moved to `dd9c1da`. PR #28 is currently unmergeable until it is rebased and retested.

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

1. Integrate PR #20 and the current PR #21 backend after review.
2. Rebase PR #28 onto the current PR #21 head, preserve its five-file delta and rerun application and contract workflows.
3. Rebase PR #23 onto the integrated backend and adapter main. Preserve the shared one-cluster limit and rerun all frontend/backend tests together.
4. Rebase this documentation release branch onto the final integrated main and rerun its documentation-triggered application workflow.
5. Obtain Account 5's final QA verdict.
6. Obtain Account 5's QA verdict for the exact integrated candidate.
7. Recover and integrate the original Forge scaffold, validate, deploy and share the existing app.
7. Run live Jira acceptance, record the real app demo, and complete the Devpost entry.

No pull request is merged automatically by this register.
