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

**Current integrated main:** `0ff10f8e40983577faaabc104d51749fdb573457`. PRs #21, #28, #34, #32 and #23 are merged. PR #23 source head `a66aa5aca3c44b3502326bb37f415339f60e79d7` has Account 5's exact-head independent source/security **PASS** ([review](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/23#pullrequestreview-6443841173)). The project remains **BLOCKED / NOT READY FOR JUDGE INSTALLATION**.

| Evidence | Exact SHA / event | Result and qualification |
|---|---|---|
| Application PR run [50830609951](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830609951) | PR #23 head `a66aa5aca3c44b3502326bb37f415339f60e79d7` | 176/176, 0 failures, 0 skips; normal PR application checks. |
| Strict integrated-release run [50831283165](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50831283165) | PR #23 head `a66aa5aca3c44b3502326bb37f415339f60e79d7`, manual `workflow_dispatch` | 176/176, 0 failures, 0 skips; required-file preflight, manifest validation, JSX build, ESLint/no-undef, syntax and all eight suites passed. |
| Forge platform run [50830610054](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830610054) | PR #23 head `a66aa5aca3c44b3502326bb37f415339f60e79d7` | 140/140, 0 failures, 0 skips; structural manifest checks passed; authenticated Forge CLI lint skipped. |
| Post-merge Application run [50841256170](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50841256170) | Current main `0ff10f8e40983577faaabc104d51749fdb573457`, push event | 176/176, 0 failures, 0 skips; normal Application workflow, not a strict integrated-release dispatch. |

The strict PR-head run is not a strict final-main run. A strict `workflow_dispatch` must be repeated on the main SHA after this documentation PR merges.

### Submission gates still open

- [ ] Authenticated Forge CLI lint using protected Forge credentials.
- [ ] Final-main strict `integrated-release` workflow run after this docs PR merges.
- [ ] Owner-authorized deployment of the existing Forge app to a non-production Jira Cloud site.
- [ ] Both Custom Entity Store indexes, `leaseExpiresAt` and `by-schema-status-completed-at`, observed in ACTIVE state.
- [ ] Hosted storage/transaction verification, including persistence, conditional claims, stale-token protection and concurrency.
- [ ] Live two-manager Jira acceptance covering permission/redaction, approval, create, assignment, links and same-key partial-write recovery.
- [ ] Actual scheduled retention execution and verification of stored 90-day tombstones.
- [ ] Explicit project/data-owner approval for the 90-day detailed-record retention policy.
- [ ] Independently tested judge installation link from an external account.
- [ ] Public YouTube demo of the live app, shorter than five minutes.
- [ ] Completed Devpost form and verified submitted state.
- [ ] Manual Jira global-page launch verification.

Do not mark an item complete from a unit test, mocked request, structural manifest check, workflow configuration or candidate-specific review alone. Fixture output demonstrates analysis behavior on synthetic data; it is not live Jira behavior.

## Documentation consolidation

PR #32's documentation and shared release workflow are already merged at `7b9156636aed28bee00edcc57a5aef28c9db0d23`. This refresh is a new documentation-only branch directly from current main `0ff10f8e40983577faaabc104d51749fdb573457`; it does not reuse PR #32 branch history. Application source, tests, workflows, manifest, package files and installation configuration are outside this change.

## Official references

- [Codegeist 2026 event page](https://codegeist2026.devpost.com/)
- [Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules)
- [Forge app distribution and installation links](https://developer.atlassian.com/platform/forge/distribute-your-apps/)
