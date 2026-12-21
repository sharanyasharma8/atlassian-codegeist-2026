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

| Requirement | Current evidence |
|---|---|
| Accepted main baseline | Commit 0032b9b6a2bd5801e047a15c964c8cefe74dd6c5 passed 74/74 tests in [run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752). This is the accepted-main baseline only. |
| PR #21 backend | Head e473f9093499dc9fbf11b01abafcbe17e32b090b passed 109/109 application and 9/9 contract tests in [runs 50788784450](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788784450) and [50788784443](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788784443). Replay visibility and 90-day tombstone code pass branch tests. Account 5's fresh verdict is pending. The adapter method remains absent and the no-issue-key privacy case is under investigation. |
| PR #28 adapter | Head d5bcc289d2480d2fd789bd565203023e29c8185c passed 118/118 application and 9/9 contract tests in [runs 50787139936](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787139936) and [50787140321](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787140321). Implementation is present, QA coverage incomplete: duplicate-page tests and active-work request assertion are missing; directional test uses symmetric Relates. Visibility adapter method is absent. Branch is stale and unmergeable against the current backend. |
| PR #23 frontend | Head b420d590279d9f5d9e8b23a63b02530491577fac passed 110/110 application and 9/9 contract tests in [runs 50788489433](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788489433) and [50788489487](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788489487). JSX, ESLint and all three frontend suites passed. Includes PR #20. |
| PR #32 docs-only CI | Head 707e8a32c68ad4191aaa31369d1c5432378d9ba3 passed 74/74, 0 failed, 0 skipped in [run 50792919244](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792919244). JSX bundle check passed for the existing `index.jsx`. ESLint config, three frontend helpers and three frontend regression files were absent; ESLint and frontend suites did not run. |
| Strict integrated-release workflow mode | Added through manual workflow_dispatch. It fails if required frontend/backend files or suites are missing and executes a fixed full suite. Not yet run on an integrated candidate. |
| Temporary integrated candidate | Candidate 407aab5e85d92404c98f6201872aa07f8748e541 passed **150/150, 0 failed, 0 skipped** in [run 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876). This older candidate received Account 5's final **FAIL** verdict and is not a main or latest-feature-head result. |
| PR #34 platform validation | Head 3e1b5aad4fd786bed34330de29ac5af07e417358. [Run 50786240549](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50786240549) passed structural validation and 105/105 application tests. Authenticated Forge CLI lint and enforcement were skipped because required secrets were unavailable. |
| 90-day retention | Implemented and branch-tested on PR #21. Account 5 re-review, project/data-owner approval and live Custom Entity Store/scheduled-trigger validation remain outstanding. |
| Forge authenticated lint and deployment | Not verified. |
| External sharing and installation link | Not verified. No judge installation link is available. |
| Independent Jira installation and live acceptance | Not verified. |
| Public YouTube demo | Not recorded or published. |
| Devpost submission | Not verified as submitted. |

The accepted-main 74-test baseline, each independent branch result, docs-only PR #32 run and temporary integrated 150-test result are separate evidence. Do not add their counts together or present them as one integrated result.

## Submission gate

Do not mark the project ready for judging until:

- Account 2 reproduces and corrects the pre-creation reservation privacy scenario, with a regression proving reservation, intent, owner and creation details cannot escape when no issue key exists.
- PR #21's replay/retention changes receive fresh independent Account 5 review; the real checkEngineeringIssueVisibility({ issueKey }) adapter method is implemented and tested on PR #28; actual adapter-to-resolver no-leak tests pass.
- PR #28 is rebased onto the latest reviewed PR #21 head, adds duplicate-page/conflicting-record tests, an active-work request assertion excluding descriptions, and an asymmetric Blocks direction regression, then passes exact-head application/contract CI and Account 5 re-review.
- Project/data owners approve the 90-day detailed-field retention and tombstone policy. Validate compaction against the real Custom Entity Store and integrate the scheduled trigger in the original Forge manifest.
- PR #34 is rebased onto the final backend/adapter stack. Authenticated Forge lint and deployment guard validation pass, then development deployment and independent Jira installation/live acceptance complete.
- PR #23 is integrated after backend/adapter work. It includes PR #20, so do not integrate PR #20 separately.
- PR #32 remains the preferred consolidated workflow. Run workflow_dispatch with validation_mode integrated-release on the exact integrated candidate ref. It must fail on missing files and execute JSX, ESLint, all three frontend regression suites, contract, engine, fixture, resolver and adapter tests with no silent omissions.
- Account 5 issues a new verdict on the exact final integrated main head.
- The original Forge scaffold and verified manifest/package files are integrated without replacing the registered app.
- External sharing is enabled and the real installation link is tested on an independent Jira Cloud site.
- Live Jira reads, manager-approved issue creation, assignment, linking, issue-security replay and recovery acceptance pass.
- The public YouTube video shows the actual application running and is shorter than five minutes.
- All Devpost fields are complete and Devpost confirms the entry is submitted.

Repository tests, fixture analysis, feature-branch workflows and recordings of precomputed output do not replace installation and live functionality requirements.

## Documentation consolidation

PR #32 is the preferred consolidated documentation and common-workflow change. It includes the earlier PR #22 documentation/CI consolidation. Do not merge #22 and #32 as separate copies of the same changes. After PR #32 is accepted, close PR #22 as superseded.

## Official references

- [Codegeist 2026 event page](https://codegeist2026.devpost.com/)
- [Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules)
- [Forge app distribution and installation links](https://developer.atlassian.com/platform/forge/distribute-your-apps/)
