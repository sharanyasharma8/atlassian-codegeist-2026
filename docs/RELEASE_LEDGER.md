# Release ledger

**Status date:** December 22, 2026  
**Application source baseline:** 56d5c0d56e7794cff39c7d3c5d47619f5c081c2a  
**Documentation status:** refreshed December 22, 2026; application source changes remain at the source baseline above.

This ledger separates automated source checks, deployed environment evidence, owner-reported production distribution and live Jira acceptance. Do not treat one category as evidence for another.

## 1. Source and automated validation
PRs #21, #28, #34, #32 and #23 are merged. PR #53 fixes Forge SDK prerelease dependencies. PR #54 validates Jira request paths and passes them through Forge's trusted-route API.

- Latest recorded main Application run: [51042908749](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/51042908749), on documentation commit 2cd5221e587d1f32cd0701c76ff71adf48bf4b84: **178/178 tests passed, 0 failed, 0 skipped**. This was a normal push-triggered Application run, not a strict integrated-release dispatch.
- Authenticated Forge lint: passed during deployment workflow [50877855771](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50877855771).
- The earlier strict integrated-release dispatch [50831283165](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50831283165) passed 176/176 on the older PR #23 head. A strict dispatch on latest main has not been recorded.

## 2. Development deployment evidence
Workflow [50877855771](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50877855771) deployed application source commit 56d5c0d56e7794cff39c7d3c5d47619f5c081c2a to the Forge development environment and upgraded the installation on sharanya-sharma.atlassian.net.

The run confirms:
- Authenticated Forge CLI lint: **PASS — no issues found**.
- Forge development deployment: **PASS** (version 2.2.0).
- efo-approval / leaseExpiresAt index: **ACTIVE**.
- efo-approval / by-schema-status-completed-at index: **ACTIVE**.
- Development install-list verification: **PASS**.
- The automated workflow does not verify app launch in Jira UI.

The app owner subsequently opened the application and completed a Jira analysis. The reported result was six customer issues, zero engineering issues, two customer clusters, zero confirmed links, zero possible matches, one no-match cluster and one insufficient-evidence cluster. The selected engineering project SHAR was empty. This verifies the live read/analysis path on the selected tenant, not the full write workflow or recommendation quality.

## 3. Production deployment and judge distribution

**App-owner reported complete on December 22, 2026:**
- Production Forge deployment completed successfully after installing local dependencies with npm ci.
- Production app installed on the Jira test site.
- External sharing enabled in Developer Console.
- Production installation link generated.
- Installation link tested using an independent account.

These steps were confirmed by the app owner in the project conversation. A production CLI log and the literal installation URL were not attached to this repository evidence. Add the exact generated installation URL to the Devpost submission and retain the successful independent-install test.

Privacy policy: [docs/PRIVACY_POLICY.md](PRIVACY_POLICY.md).  
Terms of Service: [docs/TERMS_OF_SERVICE.md](TERMS_OF_SERVICE.md).

## 4. Remaining verification limits
The following are not claimed as completed:
- Live creation, assignment and linking acceptance using the installed app.
- Live partial-write recovery and same-key reconciliation.
- Two-manager authorization and redaction acceptance.
- Hosted storage concurrency/conditional-transaction matrix.
- Actual scheduled retention-trigger execution.
- Explicit project/data-owner approval for 90-day detailed-record retention.
- Meaningful live engineering matching and developer recommendations on a populated engineering project.
- Public YouTube demo.
- Completed Devpost submission.

## 5. Submission status
The app owner reports that production distribution and the independent installation-link test are complete. The remaining submission work is to prepare representative synthetic Jira data, record and publish the under-five-minute YouTube demo, complete every required Devpost field, submit the entry and verify the submitted state.

The intended category is **Apps for Software Teams**. Do not select unsupported Rovo, Atlassian MCP, Teamwork Graph or Marketplace-published-app bonuses.
