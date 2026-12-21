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
| Accepted main baseline | Commit `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5` passed 74/74 in [run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752). Baseline only. |
| PR #21 backend | `d5d529c7e231ae370d8d61675a953f3f9722a747`: 115/115 application and 9/9 contract in [50792512683](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792512683) and [50792512665](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792512665). Account 5 resolver/security review PASS. |
| PR #28 adapter | `bc42fed71d628bdef9f5f7a191576f63b9219352`: 138/138 application and 9/9 contract in [50796737682](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796737682) and [50796737571](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796737571). Account 5 review PASS, including the real adapter-to-resolver 403 denial regression. |
| PR #23 frontend | `596f95f0e8dcab1f005152127724096b97d09bad`: 111/111 application and 9/9 contract in [50796368064](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368064) and [50796368253](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368253). JSX, ESLint/no-undef and frontend checks passed; Account 5 review PASS. |
| PR #34 platform | `9f61602b613515690944205d5fd533ebf602071d`: [run 50796467950](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796467950) passed `npm ci`, structural manifest validation and 115/115 tests. Account 5 manifest/schema review PASS. Authenticated Forge CLI lint was skipped because secrets were unavailable. |
| PR #32 normal development CI | PR #32 head `d558d4b5251c365e1faf6e7ef0661741716974eb` passed 74/74 in [run 50800534288](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50800534288). Strict preflight/platform validation skipped on the PR event. Frontend JSX and ESLint skipped because the entry/config were absent; five existing test groups ran. |
| Historical integrated candidate | `407aab5e85d92404c98f6201872aa07f8748e541` passed 150/150 in [run 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876), but Account 5's final verdict was FAIL. This applies only to that older candidate. |
| Current integrated candidate | Not yet assembled by Account 5. No strict integrated-release result is available. |
| Retention and live platform behavior | 90-day retention logic is unit-tested; data-owner approval, real Custom Entity Store persistence/index activation and scheduled execution remain outstanding. |
| Deployment, installation and demo | Authenticated Forge lint, deployment, external sharing, independent Jira installation, live acceptance, judge installation link and public demo are not verified. |

Branch results are separate. Do not add their counts or describe them as one integrated result.

## Submission gate

Do not mark the project ready for judging until:

- Account 5 assembles the exact integrated candidate from the reviewed backend, adapter, frontend and platform heads.
- Run the PR #32 workflow manually with `validation_mode=integrated-release` on that exact candidate. It must preflight the complete application and platform file set, run `npm ci`, `npm run validate:manifest`, the manifest validator test, frontend JSX bundling, ESLint/no-undef, syntax checks and all eight fixed application/frontend suites. Record candidate SHA, workflow URL, total tests, suites executed and skipped steps.
- Obtain Account 5's independent verdict on that exact integrated candidate. Existing branch-level PASS verdicts are not combined release approval.
- Pass authenticated Forge CLI lint and perform an authorized non-production deployment.
- Verify persisted `originatingAccountId`, both Custom Entity Store indexes, retention compaction and scheduled trigger behavior on Forge. Obtain project/data-owner approval for the 90-day detail retention policy.
- Complete live Jira read/write, issue visibility, approval, assignment, linking and recovery acceptance on an independent test site.
- Enable external sharing and verify the judge installation link from an independent account.
- Record and publish the actual application demo under five minutes. Complete all Devpost fields and verify submission.

## Documentation consolidation

PR #32 is the preferred consolidated documentation and common-workflow change. It includes the earlier PR #22 documentation/CI consolidation. Do not merge #22 and #32 as separate copies of the same changes. After PR #32 is accepted, close PR #22 as superseded.

## Official references

- [Codegeist 2026 event page](https://codegeist2026.devpost.com/)
- [Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules)
- [Forge app distribution and installation links](https://developer.atlassian.com/platform/forge/distribute-your-apps/)
