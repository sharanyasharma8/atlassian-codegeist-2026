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
| Accepted main baseline | Commit `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5` passed 74/74 tests in [run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752). Baseline only. |
| PR #21 backend | Head `d5d529c7e231ae370d8d61675a953f3f9722a747`: 115/115 application and 9/9 contract tests in [runs 50792512683](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792512683) and [50792512665](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792512665). Account 5's resolver/security review is PASS, not final release sign-off. The no-key privacy and issue-visibility denial paths are corrected and tested. |
| PR #28 adapter | Head `bc42fed71d628bdef9f5f7a191576f63b9219352`: 138/138 application and 9/9 contract tests passed in [runs 50796737682](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796737682) and [50796737571](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796737571). Direct backend rebase, real adapter-to-resolver 403, visibility API and adapter P2 regressions passed independent review. |
| PR #23 frontend | Head `596f95f0e8dcab1f005152127724096b97d09bad`: 111/111 application and 9/9 contract tests in [runs 50796368064](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368064) and [50796368253](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368253). JSX, ESLint and all three frontend suites passed. Account 4 confirmed the no-key redaction contract and Account 5's frontend privacy review is PASS. PR #23 remains draft. |
| PR #34 platform | Head `9f61602b613515690944205d5fd533ebf602071d`: structural validation and 115 app tests passed in [run 50796467950](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796467950). Manifest and validator declare `originatingAccountId`, both indexes and daily trigger. Authenticated Forge CLI lint skipped due missing secrets. |
| PR #32 release docs | Current head `d98b1c270fcadd4d27387737dd90a3c0058524b5`; supplied SHA `dc68e4f...` is an ancestor. Documentation-branch run 50798713578 passed 74/74; not integrated validation. |
| Strict integrated-release candidate | Disposable PR #44: PR-triggered strict workflow passed 175/175 app tests plus 1/1 manifest test, with no strict steps skipped. The literal manual workflow_dispatch was not executed. |
| Historical temporary integrated candidate | Exact candidate `407aab5e85d92404c98f6201872aa07f8748e541` passed 150/150 in [run 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876), but Account 5's final verdict was FAIL. This applies only to that older candidate and its older component snapshots. |
| Current combined candidate | Disposable PR #44 combines the five feature branches and passed strict application and platform candidate checks. It remains unmerged. |
| 90-day retention | Backend implementation and unit tests pass on PR #21. Project/data-owner approval and live Custom Entity Store/index/scheduled-trigger validation remain outstanding. |
| Forge manifest | Candidate manifest matches resolver schema and preserves registered App ID/scopes; structural validation/regression passed. Live index activation and entity-store persistence remain NOT TESTED. |
| Authenticated Forge lint and deployment | Not verified. |
| External sharing and installation link | Not verified. No judge installation link is available. |
| Independent Jira installation and live acceptance | Not verified. |
| Public YouTube demo | Not recorded or published. |
| Devpost submission | Not verified as submitted. |

The main baseline, each branch workflow, PR #32 docs-only run and historical 150-test candidate are separate evidence. Do not add their counts or call them one integrated result.

## Submission gate

Do not mark the project ready for judging until:

- Execute a literal manual workflow_dispatch with `validation_mode=integrated-release` if/when an authorized Actions control is available. The same strict mode has already passed in the candidate PR run, but this is not the requested dispatch event.
- Complete authenticated Forge CLI lint and authorized non-production deployment; verify both indexes are ACTIVE.
- Retain PR #44 as the disposable candidate only; do not merge it. Keep PR #36 closed and preserve its historical FAIL.
- Record and review the exact PR #44 candidate runs, then obtain independent Account 5 integrated-source sign-off. Do not substitute branch-level results.
- Obtain Account 5's independent verdict on that exact integrated candidate. The latest backend, adapter and frontend reviews are branch-level passes, not a combined release verdict.
- Obtain project/data-owner approval for 90-day detailed-field retention. Validate real Custom Entity Store compaction, tombstone durability, index behavior and scheduled execution.
- Configure protected Forge credentials and pass authenticated Forge CLI lint. Validate and run the authorized development deployment workflow.
- Install on an independent Jira Cloud site and verify current-user issue visibility, reads, manager-approved issue creation, assignment, linking, storage, retention and recovery.
- Enable external sharing and test the actual judge installation link from an independent account.
- Publish a public YouTube demo showing the actual app in Jira in under five minutes.
- Complete all Devpost fields and verify the entry is submitted.

Repository tests, fixture analysis, independent branch workflows and precomputed recordings do not replace installation and live functionality requirements.

## Documentation consolidation

PR #32 is the preferred consolidated documentation and common-workflow change. It includes the earlier PR #22 documentation/CI consolidation. Do not merge #22 and #32 as separate copies of the same changes. After PR #32 is accepted, close PR #22 as superseded.

## Official references

- [Codegeist 2026 event page](https://codegeist2026.devpost.com/)
- [Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules)
- [Forge app distribution and installation links](https://developer.atlassian.com/platform/forge/distribute-your-apps/)
