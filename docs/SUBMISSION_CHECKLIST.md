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
| Forge app registration | The team reports that the app is registered in the Codegeist developer space. The original scaffold and app ID are not integrated into this repository. |
| Forge source scaffold | Original local Forge CLI project still needs to be provided and integrated. |
| Root manifest and package configuration | No verified root `manifest.yml`, `package.json` or package lockfile is present in the repository tree. |
| Integrated application CI on main | Main commit `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5` passed 74/74 tests. The approval, frontend result and adapter work remains in separate open PRs. |
| Current feature branch CI | PR #21 passed 103/103 application and 9/9 contract tests. PR #23 passed 106/106 and 9/9. PR #28's 103/103 and 9/9 runs are on an older base; PR #28 currently needs rebase and rerun. These counts are separate, not a combined result. |
| Account 5 final QA verdict | Not supplied in the reviewed PR discussion. |
| Forge lint and production deployment | Not verified. |
| External sharing configuration | Not verified. |
| Judge installation link | Not available or tested. |
| Independent Jira test site | Not prepared or verified. |
| Live Jira reads and approved writes | Not verified. |
| Live recovery acceptance | Not verified. |
| Public YouTube demo | Not recorded or published. |
| Project description and Forge explanation | Drafted in `docs/SUBMISSION_COPY.md`; the Devpost fields have not been submitted or verified. |
| Category and bonus selection | Apps for Software Teams is the recommended fit. No submitted selection has been verified. |
| Devpost submission | Submission completion has not been verified. |

## Submission gate

Do not mark the project ready for judging until:

- The current feature branches are integrated in the agreed order.
- The final integrated application workflow passes on main.
- Account 5 supplies the final QA verdict and known limitations.
- The original Forge scaffold and verified manifest/package files are integrated.
- Forge validation and production deployment pass.
- The app owner enables the correct external sharing setting and supplies the real installation link.
- The link is tested by installing the app on an independent Jira Cloud site.
- Live Jira reads, manager-approved issue creation, assignment, linking and recovery are accepted.
- The public YouTube video shows the actual app running and is shorter than five minutes.
- All Devpost fields are completed and Devpost confirms the entry is submitted.

Repository tests, fixture analysis, a feature-branch workflow or a recording of precomputed output do not replace the installation and live functionality requirements.

## Official references

- [Codegeist 2026 event page](https://codegeist2026.devpost.com/)
- [Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules)
- [Forge app distribution and installation links](https://developer.atlassian.com/platform/forge/distribute-your-apps/)
