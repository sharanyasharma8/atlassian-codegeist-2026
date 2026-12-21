# Codegeist 2026 submission checklist

**Status date:** December 21, 2026

Official sources: [Codegeist 2026 event page](https://codegeist2026.devpost.com/) and [official rules](https://codegeist2026.devpost.com/rules).

## Deadline

The published submission deadline is **December 22, 2026 at 12:00 PM Pacific Standard Time**. This is **December 23, 2026 at 1:30 AM India Standard Time**.

The submission period closes at that time. A saved draft is not a submitted entry. Confirm the deadline and submission state directly in Devpost before the deadline.

## Required submission materials

The official rules require all of the following:

1. A working project built using Atlassian Forge and integrated with at least one eligible Atlassian product or platform capability.
2. An installation link that allows judges and the review team to install and test the app.
3. A public YouTube demonstration video shorter than five minutes. It must show the project functioning on the platform for which it was built.
4. A text description that explains the project's features and functionality.
5. An explanation of how the project meets the Forge technology requirement.
6. A project category selection and any applicable bonus-prize selection and supporting write-up.
7. Detailed judge setup instructions for every configuration step and integration needed to run the app.

Submission materials must be in English or include English translations. The video must not include third-party trademarks or copyrighted music or material unless permission has been obtained. The project must be the entrant's original work product, solely owned by the entrant, and comply with applicable third-party licences and intellectual property rights. If the entry is made for a team or organisation, one authorised representative must submit it. Confirm that the entrant also meets the official eligibility requirements before submitting.

## Category and bonus-prize fit

The strongest category fit is **Apps for Software Teams**, because the app supports software teams by connecting customer problem evidence with engineering issues and assignment decisions.

Do not select the Best Agents bonus because the reviewed source does not include a Rovo agent, agent connector, skill or action module. Do not select the Best app with Atlassian MCP bonus because the source does not expose an MCP server. Do not select the Teamwork Graph integration bonus because no Teamwork Graph API or connector use is present. Do not select the Best Marketplace published app bonus unless the app is published or submitted for Marketplace listing and the required listing or review-ticket link exists. No bonus-prize eligibility is currently evidenced by the repository.

## Current project readiness

| Requirement | Current evidence (December 21, 2026) |
|---|---|
| Accepted main baseline | Main commit `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5` passed 74/74 tests, 0 failed in [run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752). This is the accepted-main baseline only. |
| PR #21 approval backend latest head | Head `e473f9093499dc9fbf11b01abafcbe17e32b090b` passed 109/109 application and 9/9 contract tests in [runs 50788784450](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788784450) and [50788784443](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788784443). Resolver-side visibility preflight and 90-day tombstone compaction are implemented and unit-tested. The real adapter method remains a dependency, and Account 5 re-review is pending. |
| PR #28 adapter latest head | Head `d5bcc289d2480d2fd789bd565203023e29c8185c` passed 118/118 application and 9/9 contract tests in [runs 50787139936](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787139936) and [50787140321](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787140321). Its code/tests address page-key dedup/conflicts, active-work field minimization and reverse directional-link handling. It does not yet export `checkEngineeringIssueVisibility`. It is based on old PR #21 head `dd9c1da4b70025c3725b1b478b58cb34e45d8a02` rather than current `e473f909...`; GitHub reports 6 ahead/5 behind and unmergeable. Rebase and Account 5 re-review are required. |
| PR #23 frontend latest head | Head `b420d590279d9f5d9e8b23a63b02530491577fac` passed 110/110 application and 9/9 contract tests in [runs 50788489433](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788489433) and [50788489487](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788489487). JSX bundling, frontend ESLint and all three frontend regression suites passed. It includes all seven PR #20 commits. Its redacted UI support does not implement the backend adapter method. |
| PR #32 consolidated CI | Docs-only head `2e7664ddbcb9cca1f294117bd11ac38eee1d6b2d` passed 74/74 tests, 0 failed and 0 skipped in [run 50789736996](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50789736996). Frontend feature files are absent from that docs-only checkout. The common workflow retains ESLint and all three frontend regression test files, which ran in the integrated candidate and latest PR #23 branch CI. |
| Temporary integrated candidate | Account 5 reviewed `407aab5e85d92404c98f6201872aa07f8748e541` on temporary PR #36. [Run 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876) passed **150/150 tests, 0 failed, 0 skipped**. The candidate used older branch snapshots and was closed unmerged. Account 5's final verdict was **FAIL**. |
| PR #34 platform validation | Latest draft head `3e1b5aad4fd786bed34330de29ac5af07e417358`, based on old PR #21 head `ba022a557e3a947a53a2f13a774e2c7eaab0e404`. [Run 50786240549](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50786240549) passed structural manifest validation and 105/105 application tests. Authenticated Forge CLI lint and enforcement were skipped because `FORGE_EMAIL` and `FORGE_API_TOKEN` were not configured. |
| Retention policy | PR #21 latest head implements 90-day detail retention and a durable schema-version-3 tombstone with a no-duplicate-create regression. Project/data-owner approval, Account 5 re-review and live Custom Entity Store/scheduled-trigger validation remain outstanding. |
| Forge app registration and scaffold | The team reports registration in the Codegeist developer space. The original generated scaffold, verified root manifest and package files are not fully integrated into the application branch. |
| Authenticated Forge lint and deployment | Not verified. |
| External sharing and installation link | Not verified. No working judge installation link is available. |
| Independent Jira installation | Not verified. |
| Live Jira reads, approved writes and recovery | Not verified, including real adapter visibility checks, issue-level security, Custom Entity Store runtime behavior and recovery. |
| Public YouTube demo | Not recorded or published. |
| Devpost submission | Draft materials exist, but submission has not been verified. |

The accepted-main 74-test baseline, independent branch results, docs-only PR #32 result and temporary integrated 150-test result are separate records. Do not add their counts together or describe any as the final result on main.

## Submission gate

Do not mark the project ready for judging until:

- The real adapter exports and tests `checkEngineeringIssueVisibility({ issueKey })` in the current user's Jira context. The resolver must remain fail-closed and pass actual adapter-to-resolver no-leak tests.
- Account 5 re-reviews the latest PR #21 and rebased PR #28 heads. The final verdict on temporary candidate `407aab5e85d92404c98f6201872aa07f8748e541` remains FAIL.
- PR #28 is rebased onto the latest reviewed PR #21 head, preserves all duplicate-page, conflicting-record, active-field and reverse-direction regressions, and passes application/contract CI on the rebased exact head.
- Project and data owners approve or revise the implemented 90-day detailed-field retention and durable tombstone policy. Validate compaction against the real Custom Entity Store and integrate the scheduled trigger in the original Forge manifest.
- PR #34 is rebased onto the final backend/adapter stack. Authenticated Forge lint, deployment guard validation and independent Jira installation/live acceptance must pass.
- PR #23 is integrated after backend/adapter work. It includes PR #20, so do not integrate both branches separately.
- PR #32 remains the preferred consolidated application workflow, including frontend ESLint and all three frontend regression files. The final integrated workflow must pass on main.
- A new Account 5 verdict is issued for the exact final integrated main head.
- The original Forge scaffold and verified manifest/package files are integrated without replacing the registered app.
- External sharing is enabled and the real installation link is tested on an independent Jira Cloud site.
- Live Jira reads, manager-approved issue creation, assignment, linking, issue-security replay and recovery acceptance pass.
- The public YouTube video shows the actual application running and is shorter than five minutes.
- All Devpost fields are completed and Devpost confirms the entry is submitted.

Repository tests, fixture analysis, a feature-branch workflow or a recording of precomputed output do not replace installation and live functionality requirements.

## Documentation consolidation

PR #32 is the preferred consolidated documentation and common-workflow change. It includes the earlier PR #22 documentation/CI consolidation. Do not merge #22 and #32 as separate copies of the same changes. After PR #32 is accepted, close PR #22 as superseded.

## Official references

- [Codegeist 2026 event page](https://codegeist2026.devpost.com/)
- [Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules)
- [Forge app distribution and installation links](https://developer.atlassian.com/platform/forge/distribute-your-apps/)
