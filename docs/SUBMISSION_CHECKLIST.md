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

| Requirement | Evidence available on December 21, 2026 |
|---|---|
| Accepted main baseline | Main commit 0032b9b6a2bd5801e047a15c964c8cefe74dd6c5 passed 74/74 tests, 0 failed in [run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752). This is the accepted-main baseline only. |
| PR #21 approval backend | Head ba022a557e3a947a53a2f13a774e2c7eaab0e404 passed 106/106 application and 9/9 contract tests in [runs 50776844402](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776844402) and [50776844434](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776844434). The completed-approval replay authorization P1 remains open. |
| PR #28 Jira adapter | Head b540b9473f7715d7bec47665643f5571a37f1ec1 passed 115/115 application and 9/9 contract tests in [runs 50775506684](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50775506684) and [50775506760](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50775506760). It is still based on the old PR #21 head dd9c1da4b70025c3725b1b478b58cb34e45d8a02 and is not mergeable against current backend head ba022a557e3a947a53a2f13a774e2c7eaab0e404. It must be rebased, the three adapter P2 findings fixed and both workflows rerun. |
| PR #23 frontend | Head cc837c66c521cf660edffdcc63d7af2f5f0e1ea0 passed 106/106 application and 9/9 contract tests in [runs 50771301433](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771301433) and [50771301409](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771301409). It contains all seven commits in PR #20 and should be integrated instead of merging #20 separately. |
| PR #32 consolidated CI | The pre-refresh PR #32 head 65539e43dd6fd4e8e4aa71e04390a351673971179a passed 74/74 tests in [run 50778427705](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778427705). The docs-only checkout lacked frontend source/config, so conditional frontend lint and tests were skipped there. |
| Temporary integrated candidate | Account 5 reviewed candidate 407aab5e85d92404c98f6201872aa07f8748e541 on temporary PR #36. [Run 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876) passed **150/150 tests, 0 failed, 0 skipped**, including JSX bundling, frontend ESLint, syntax and combined backend/frontend test groups. PR #36 was closed unmerged. This is not a main result and not the current PR #32 head. |
| Account 5 final QA verdict | **FAIL. Release not approved.** Two P1 and five P2 findings remain. The 150 passing tests did not clear the completed-result authorization issue, Forge/live acceptance gap, three adapter findings, detailed-record retention or PR #28 stale-base dependency. |
| PR #34 Forge platform validation | Latest head 1d98df45137b1cb10fc8297d70edeb15e874b639, draft and stacked on PR #21 head ba022a557e3a947a53a2f13a774e2c7eaab0e404. Successful [run 50778821692](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778821692) passed structural manifest validation and the application step, with 105/105 application tests reported by the PR. Authenticated Forge CLI lint and its enforcement step were skipped because FORGE_EMAIL and FORGE_API_TOKEN were not configured. |
| 90-day detailed-field retention | A proposed policy would retain detailed approval fields for 90 days after completion, then compact them to a durable operation-identity/terminal-state tombstone. It requires project and data-owner approval and has not been implemented. |
| Forge app registration | The team reports registration in the Codegeist developer space. The original scaffold and verified app manifest/package configuration are not integrated in this repository. |
| Forge lint and deployment | Authenticated Forge CLI lint is unverified. No deployment is confirmed. |
| External sharing and installation link | Not verified. No working judge installation link is available. |
| Independent Jira site | Installation and live acceptance are not verified. |
| Live Jira reads and approved writes | Not verified, including issue-level security, Custom Entity Store transaction behavior and recovery. |
| Public YouTube demo | Not recorded or published. |
| Devpost submission | Draft materials exist, but the project has not been verified as submitted. |

The accepted-main 74-test result, independent branch results, docs-only PR #32 result and temporary integrated 150-test result are separate records. Do not add their counts together or describe any of them as a final main-branch total.

## Submission gate

Do not mark the project ready for judging until:

- The P1 completed-approval replay path re-authorizes the target issue in the requesting manager's Jira context, redacts denied results and passes a cross-manager 403 regression.
- Authenticated Forge CLI lint passes against the registered app, followed by a verified development deployment, an independent Jira installation and live Jira permission, storage and recovery acceptance.
- PR #28 is rebased onto the reviewed PR #21 backend head, its three adapter P2 findings are fixed, the five-file adapter delta and actual-adapter resolver regressions are preserved, and its application/contract workflows pass on the exact new head.
- The project/data owner approves or changes the proposed 90-day detail-retention period and durable tombstone policy. The compacted tombstone must still prevent duplicate issue creation.
- PR #23 is rebased and integrated after backend/adapter work. PR #23 includes PR #20, so do not integrate both branches separately.
- PR #32's consolidated application workflow remains the one CI path, including frontend ESLint and all three frontend regression tests. The final integrated workflow must pass on main.
- Account 5 reviews the exact final integrated main head again. The current verdict on temporary candidate 407aab5e85d92404c98f6201872aa07f8748e541 is FAIL.
- The original Forge scaffold and verified manifest/package files are integrated without replacing the registered app.
- External Sharing is enabled by the app owner and the real production installation link is tested on an independent Jira Cloud site.
- Live Jira reads, manager-approved issue creation, assignment, linking, issue-security replay and recovery acceptance pass.
- The public YouTube video shows the actual app running and is shorter than five minutes.
- All Devpost fields are completed and Devpost confirms the entry is submitted.

Repository tests, fixture analysis, a feature-branch workflow or a recording of precomputed output do not replace installation and live functionality requirements.

## Documentation consolidation

PR #32 is the preferred consolidated documentation and common-workflow change. It includes the earlier PR #22 documentation/CI consolidation. Do not merge #22 and #32 as separate copies of the same changes. After PR #32 is accepted, close PR #22 as superseded.

## Official references

- [Codegeist 2026 event page](https://codegeist2026.devpost.com/)
- [Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules)
- [Forge app distribution and installation links](https://developer.atlassian.com/platform/forge/distribute-your-apps/)
