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
| Accepted main baseline | `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`; baseline-only run 50650490752 passed 74/74. |
| PR #21 backend | Current branch head `d58919327770bd7eda354067f1eb55c7add1f207`; current-head CI [50804246902](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50804246902) passed 115/115 app, [50804246821](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50804246821) passed 9/9 contracts. Runtime security PASS remains anchored to unchanged runtime `d5d529c7e231ae370d8d61675a953f3f9722a747`; `27d9994...` is JSDoc-only and d589 is docs-only. |
| PR #28 adapter | Merged at `1010aa95d7beadd2e29c0cc17c52dfc21bdeb7c7` from `265e53e97afd612f7c3d3b96099cb5658dddb5e0`; exact Application runs 50808404879, 50808540798 and post-merge 50817745386 all passed 139/139. Account 5 exact-head source-review PASS. |
| PR #23 frontend | `596f95f0e8dcab1f005152127724096b97d09bad`: 111/111 application, 9/9 contract; Account 5 privacy PASS. |
| PR #34 platform | Merged at `c2ca230100d20c3764d8c9af7702e07b717b85c5` from exact source head `8c44ef2393f782d7ff38a704a6a437939435bea7`. Exact-head Forge runs 50817848598 and 50817858950 each passed 140/140 plus structural manifest validation. Account 5 exact-head PASS in comment [6442439627](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/34#issuecomment-6442439627). Authenticated Forge CLI lint skipped; no deployment/live acceptance. |
| PR #32 normal development CI | Exact head `a836ed0c348e1c8c6a110a10fe1fdba9b3e3d316` on main `c2ca230100d20c3764d8c9af7702e07b717b85c5`; one commit ahead / zero behind, 13 paths. Run 50828276016 passed 139/139 across five suites; JSX/ESLint await PR #23 integration. |
| PR #44 Account 5 candidate | Pinned candidate `151fe39cf6aba01414ee8dcd4dcddbfbf5c78124`; strict PR-event run 50801872777 passed 175/175 plus 1/1 manifest regression; platform run 50801872767 passed 139/139. Account 5 integrated source/security PASS applies only to this candidate's pins. It was not manual dispatch. |
| PR #49 integrated candidate | Exact candidate `8505ef63c8849644f3176f8aabba78e9054fada6`; application workflow 50808355862 and platform workflow 50808356127 completed successfully. Account 5 independent source-review PASS is recorded on this exact SHA (comment [6441613733](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/49#issuecomment-6441613733)); candidate-specific only, not final release authorization. PR-event run was not the manual PR #32 strict dispatch; authenticated Forge CLI lint skipped. |
| Refreshed PR #46/#47 candidate checks | PR #46 `a381dfab10aac6ee8f0826c21c296dac9586b6cd`: 175/176 app, 139/140 platform. PR #47 `07e04a6846f873c15614fa83619ec2c40b8eebc3`: same totals. Each has one test-fixture failure for submitting `Blocks` while test metadata only returns `Relates`. No new Account 5 verdict on #47. |
| Historical integrated candidate | `407aab5e85d92404c98f6201872aa07f8748e541` passed 150/150 in [50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876), but Account 5's historical verdict was FAIL for that older candidate only. |
| Retention and live platform behavior | Unit-tested only. Data-owner approval, real Custom Entity Store persistence/index activation, scheduled invocation and tombstone persistence remain unverified. |
| Deployment, installation and demo | Authenticated Forge lint, owner-authorized non-production deployment, manual page launch, live Jira acceptance, external sharing, judge installation link and public demo are not verified. |

Branch-level results are separate from disposable candidate results. Do not add counts together or substitute old candidate results for refreshed candidate validation.

## Submission gate

Do not mark the project ready for judging until all of the following are complete:

- Treat PR #49's Account 5 source-review PASS as limited to candidate SHA `8505ef63c8849644f3176f8aabba78e9054fada6`; it is not final release authorization.
- After PR #32 merges, ask Account 4 to rebase PR #23 last, retain frontend tests/JSX/lint, and run final integrated validation.
- After PR #32 merges, ask Account 4 to rebase PR #23 onto the resulting main as the last component integration. Validate its full frontend suite, JSX build and ESLint/no-undef.
- Run PR #32's current workflow manually with `validation_mode=integrated-release` on the exact integrated candidate. It must preflight the complete app/frontend/platform file set, run plain `npm ci`, manifest validation and regression, syntax checks, JSX bundle, mandatory ESLint/no-undef and all eight fixed application/frontend suites. Record candidate SHA, URL, test counts and skips.
- Configure protected Forge credentials and pass authenticated Forge CLI lint.
- Only after the software gates pass, have the project owner authorize development deployment to a non-production Jira site.
- Verify persisted `originatingAccountId`, both Custom Entity Store indexes, conditional claims/token updates, cursor pagination, five-field tombstone compaction/replay and two-manager permission behavior using an approved hosted harness.
- Obtain project/data-owner approval for the 90-day detailed-record retention policy.
- Complete live Jira read/write, issue visibility, approval, assignment, linking and recovery plus manual Jira page-launch acceptance on an independent test site.
- Enable external sharing and verify the judge installation link from an independent account.
- Record and publish the actual application demo under five minutes. Complete all Devpost fields and verify submission.

## Documentation consolidation

PR #32 is the preferred consolidated documentation and common-workflow change. It includes the earlier PR #22 documentation/CI consolidation. Do not merge #22 and #32 as separate copies of the same changes. After PR #32 is accepted, close PR #22 as superseded.

## Official references

- [Codegeist 2026 event page](https://codegeist2026.devpost.com/)
- [Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules)
- [Forge app distribution and installation links](https://developer.atlassian.com/platform/forge/distribute-your-apps/)
