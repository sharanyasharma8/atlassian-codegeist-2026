# Acceptance test plan

## Verification status

The accepted main baseline is commit `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`. Its Node 26 application workflow passed **74 tests, 74 passed and 0 failed** in [run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752). It includes PR #25's fixture analysis against independent ground truth.

The current feature branches have separate CI evidence:

- PR #20 frontend approval validation: **77/77** application tests, [run 50645900171](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50645900171).
- PR #21 current head `dd9c1da4b70025c3725b1b478b58cb34e45d8a02`: **103/103** application tests and **9/9** contract tests, [runs 50771613697](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771613697) and [50771613724](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771613724).
- PR #23 current head `cc837c66c521cf660edffdcc63d7af2f5f0e1ea0`: **106/106** application tests and **9/9** contract tests, [runs 50771301433](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771301433) and [50771301409](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771301409).
- PR #28 head `7394487f09d393b25f52db375a79372234362401`: **103/103** application tests and **9/9** contract tests, [runs 50663324802](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50663324802) and [50663324689](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50663324689). These runs target an older PR #21 base; GitHub reports PR #28 as unmergeable. Rebase and rerun are required.

These are independent branch results, not one integrated count. None is a final combined application result on `main`. Account 5's explicit final QA verdict has not been found in the reviewed PR #22 discussion. Do not describe the application as fully integrated or judge-ready until the feature PRs are rebased and integrated, a combined main workflow passes, QA approves the exact integrated candidate, and deployment and live Jira acceptance are verified.

## Test categories

### Fixture testing

Synthetic records under fixtures/ exercise the analysis inputs and expected scenarios. tests/fixtures.test.mjs checks fixture integrity and ground-truth separation. The expected labels are evaluation references, not application results. Fixture tests do not connect to Jira.

### Unit and CI testing

The accepted main baseline can be run with:

    node --test tests/contracts.test.mjs src/engine/analysis.test.mjs tests/fixtures.test.mjs src/resolvers/core.test.mjs src/jira/adapter-core.test.mjs

After PRs #20, #21, #23 and #28 are integrated, run the full local suite, including the frontend regression tests, with:

    node --test tests/contracts.test.mjs src/engine/analysis.test.mjs tests/fixtures.test.mjs src/resolvers/core.test.mjs src/jira/adapter-core.test.mjs src/frontend/approval-validation.test.mjs src/frontend/approval-results.test.mjs src/frontend/execution-pack.test.mjs

PR #20 adds frontend approval validation tests. PR #21 adds reservation, concurrency and recovery tests. PR #23 adds approval-result and manual-reconciliation UI tests. PR #28 extends the Jira adapter tests for duplicate-marker and ambiguous-create outcomes. PR #25 has merged and its fixture test is now part of main. It runs the analysis through the application entry point and compares calculated outputs with separate ground truth. The full command is for the remaining integrated state after PRs #20, #21, #23 and #28 are present.

The sole integrated workflow is .github/workflows/app-module-tests.yml. On the accepted main baseline it uses Node 26, checks module syntax, runs the shared contract, engine, fixture, resolver and Jira adapter test files, and bundle-checks the frontend JSX. PR #22 proposes removing contract-tests.yml and engine-tests.yml because they rerun test files already covered by the application workflow. PRs #20 and #23 extend the same application workflow with frontend lint and approval regression tests. Those checks become part of main only after the feature changes merge. The integrated workflow is the source of truth for the combined test count. Unit tests use controlled inputs and stubbed Jira requests; they do not prove live Forge storage behavior or a Jira installation.

### Live Forge and Jira acceptance

Live acceptance requires the generated Forge scaffold to be integrated and verified in this repository, followed by manifest validation, deployment, Jira Cloud installation, prepared Jira data and real user permissions. It must verify live Jira reads, approval reservation storage, issue creation, assignment, linking and recovery. These checks have not been run.

The original local Forge CLI scaffold and its verified root manifest, package configuration and lockfile are not integrated into the repository. This source-integration blocker is separate from live Forge/Jira acceptance and the independent submission requirements tracked in [the blocked work register](BLOCKED_WORK.md).

Do not describe fixture tests or unit/CI tests as live Jira acceptance. See [the judge setup](JUDGE_SETUP.md) and [the live acceptance checklist](../tests/ACCEPTANCE.md).

## Test data

Use the synthetic records in `fixtures/`.

The ground-truth file is an evaluation reference only. Do not pass its expected clusters or classifications into the analysis functions.

## Resolver request validation

| ID | Scenario | Expected result |
|---|---|---|
| R01 | `getProjectOptions` is called without a query | Returns a bounded set of projects visible to the current user |
| R02 | `getAssignableUsers` is called for the target project | Returns only users assignable in that project |
| R03 | Dashboard request has an empty customer or engineering project list | Request is rejected before Jira API calls |
| R04 | Dashboard request contains duplicate project keys | Request is rejected |
| R05 | Target project is not in the selected engineering project list | Request is rejected |
| R06 | Lookback is outside 1 through 365 days or is not an integer | Request is rejected |
| R07 | Approval request contains duplicate cluster IDs | Request is rejected before loading or writing |
| R08 | Approval request has a blank assignee, summary, issue type or link type | Request is rejected |

## Core workflow

| ID | Scenario | Expected result |
|---|---|---|
| A01 | Analyze the customer and engineering fixtures | Results are calculated from issue and changelog records |
| A02 | Cluster the three large CSV export complaints | A recurring cluster is produced with a representative issue and explanation |
| A03 | Cluster the three inventory synchronization complaints | A separate recurring cluster is produced with an explanation |
| A04 | Cluster the two duplicate payment-attempt complaints | A separate recurring cluster is produced with an explanation |
| A05 | Analyze the two delayed login-code complaints | A separate recurring cluster is produced with an explanation |
| A06 | Analyze the two duplicate webhook-delivery complaints | A separate recurring cluster is produced with an explanation |
| A07 | Analyze the invoice PDF singleton | It is not merged into the large CSV export cluster |
| A08 | Analyze the bulk import progress singleton | It is not automatically merged into the CSV export cluster |
| A09 | Include ambiguous wording | The result exposes uncertain matches rather than forcing a cluster |
| A10 | Include unrelated issues | Unrelated issues are not grouped solely because they share a generic term |

## Incomplete retrieval

| ID | Scenario | Expected result |
|---|---|---|
| A11 | A customer project search fails or is truncated | Coverage is marked incomplete and no no-match recommendation is made for affected clusters |
| A12 | Engineering search fails or is truncated | A cluster is not presented as uncovered solely because candidate data is missing |
| A13 | Changelog bulk fetch is truncated or fails | Historical evidence is marked incomplete and unsupported owner recommendations are withheld |
| A14 | One selected project returns 403 | The failed project is listed in coverage warnings and partial data is not presented as exhaustive |

## Engineering relationship classification

| ID | Scenario | Expected result |
|---|---|---|
| B01 | Export cluster contains a real Jira link to ENG-201 | Classification is confirmed linked engineering work |
| B02 | Inventory cluster has a text candidate ENG-202 but no Jira link | Classification is possible match |
| B03 | Login cluster has a text candidate ENG-203 but no Jira link | Classification is possible match |
| B04 | Payment cluster has no qualifying current candidate | Display No matching engineering work found in the analysed data |
| B05 | Webhook cluster has no qualifying current candidate | Display No matching engineering work found in the analysed data |
| B06 | A possible match is displayed | It is never shown as a confirmed Jira link |
| B07 | A cluster has a confirmed link | The UI does not claim the linked issue resolved the customer problem |
| B08 | The analysis window excludes old engineering issues | Old history does not silently become a current possible match |

## Explanation and evidence

| ID | Scenario | Expected result |
|---|---|---|
| C01 | Open a cluster | Show its customer issue keys and representative summary |
| C02 | Inspect cluster explanation | Show the shared terms or other evidence used by the analysis |
| C03 | Open a possible match | Show candidate issue key and similarity evidence |
| C04 | Inspect confirmed relationship | Show the actual Jira link and link type |
| C05 | No candidate is found | Show the selected engineering project and analysis period |
| C06 | Description is missing | Use available summary text and disclose missing description data |
| C07 | Description is in Atlassian Document Format | Text extraction handles nested document content |

## Developer recommendations

| ID | Scenario | Expected result |
|---|---|---|
| D01 | Developer has previous assignee history on related work | Recommendation shows the related issue keys and assignment evidence |
| D02 | Developer only authored a status or priority change | That event is not counted as previous assignment |
| D03 | Developer has no relevant assignment history | The UI discloses that evidence is unavailable |
| D04 | Developer is not assignable in the target project | Developer is not offered as a valid assignee |
| D05 | Two developers have relevant history | Recommendation explanation makes the ranking basis visible |
| D06 | Several uncovered clusters are allocated in one run | Proposed assignments are considered together to avoid arbitrary concentration |
| D07 | Manager changes a recommended owner | The selected owner is preserved for the approval request |

## Assigned-work indicators

| ID | Scenario | Expected result |
|---|---|---|
| E01 | Developer has four unresolved assigned issues | Display the raw count of four |
| E02 | Two unresolved issues have due dates before the as-of date | Display the raw overdue count of two |
| E03 | Completed issue has a past due date | It is excluded from unresolved and overdue counts |
| E04 | Issue has no due date | It contributes to unresolved count but not overdue count |
| E05 | Issue is restricted or unavailable | Do not assume it is absent from the wider project |
| E06 | User views assigned-work indicators | Do not label counts as capacity or availability |

## Approval and Jira writes

An analysis can identify and recommend several independent clusters. The MVP approval resolver accepts at most one approved cluster per invocation, so the manager submits a separate approval request for each cluster.

| ID | Scenario | Expected result |
|---|---|---|
| F01 | Manager only runs analysis | No Jira write API is called |
| F02 | Manager edits the recommended owner | Preview reflects the edited owner |
| F03 | Manager edits the issue summary or description | Preview reflects the edited content |
| F04 | Manager cancels the preview | No Jira write API is called |
| F05 | Manager approves one uncovered cluster | Exactly one engineering issue is created for that cluster |
| F06 | Manager approves an uncovered cluster | Exactly one cluster is approved in the request. Each additional independent cluster requires a separate approval request. Analysis may still identify and recommend multiple clusters across the overall result. |
| F07 | Handoff is created | Supporting customer issue keys and evidence appear in the execution pack |
| F08 | Issue creation fails | No issue-link request is sent and the error is shown |
| F09 | Issue creation succeeds but assignment fails | Created issue key is preserved and the assignment failure is visible |
| F10 | Issue creation succeeds but one link fails | Partial result identifies successful and failed links |
| F11 | Manager retries failed links | Existing engineering issue is reused |
| F12 | Manager submits the same cluster twice | Duplicate protection prevents a second engineering issue |
| F13 | Link type is unavailable | No unverified relationship is claimed |
| F14 | User lacks Create Issues permission | No create request is treated as successful |
| F15 | User lacks Link Issues permission | Issue creation result is preserved and linking failure is explained |
| F16 | Approved cluster belongs to a different analysis snapshot | Approval is rejected |
| F17 | Analysis snapshot belongs to another account or Jira site | Approval is rejected |
| F18 | Analysis snapshot has expired | Approval is rejected |
| F19 | Cluster is confirmed, possible, incomplete or has insufficient evidence | Cluster cannot be approved for new issue creation |
| F20 | Selected owner is no longer assignable at approval time | Approval is rejected before issue creation |
| F21 | Analysis or preview is requested | No Jira write endpoint is called |
| F22 | Completed approval is submitted again | Existing result is returned without creating another issue |
| F23 | Create request times out with an uncertain outcome | Idempotency marker is checked before any create retry |
| F24 | Issue creation succeeds but assignment or linking fails | Created issue is preserved and only unfinished operations are retried |
| F25 | Two managers approve the same site, target project and cluster concurrently | Only one invocation claims the active reservation and starts the Jira create path |
| F26 | A completed approval is submitted again | The saved completed result is returned without another Jira write |
| F27 | A create response is lost or ambiguous | The Jira marker is checked before a retry; ambiguous duplicates are surfaced for reconciliation |
| F28 | Assignment failed after issue creation | The saved issue is reused and assignment is retried without creating another issue |
| F29 | Some customer links failed | Existing links are retained and only missing links are retried |

## Reliability and empty states

| ID | Scenario | Expected result |
|---|---|---|
| G01 | Customer project returns no issues | Helpful empty state |
| G02 | Engineering search returns no issues | No-match wording is scoped to the analysed data |
| G03 | Search returns multiple pages | All pages within the configured limit are handled |
| G04 | Jira returns 403 | Permission explanation is shown |
| G05 | Jira returns 429 | Request is handled without duplicate writes |
| G06 | Jira returns 5xx | Error is shown and the analysis can be retried |
| G07 | Changelog history is empty | Historical assignment evidence is marked unavailable |
| G08 | API response has a missing optional field | Analysis continues where safe and reports the missing evidence |
| G09 | Analysis exceeds the configured input limit | The app reports the scope instead of silently truncating data |
| G10 | Browser reloads after a successful create | Existing result is recoverable and retry does not create a duplicate |

## Required automated test groups

Once the resolver, Jira adapter and approval handlers are implemented, the smallest useful automated application suite should cover:

1. Fixture integrity and ground-truth separation.
2. Text normalization and ADF extraction.
3. Clustering, explanation and ambiguous examples.
4. Confirmed links versus possible matches versus no match.
5. Historical assignee reconstruction.
6. Workload counts and overdue calculations.
7. Recommendation evidence and assignability.
8. Resolver request validation and incomplete-coverage handling.
9. Approval gating and snapshot ownership/expiry validation.
10. Create, assign and link success and failure paths.
11. Idempotency marker lookup and duplicate confirmation protection.

The complete live installation flow remains a manual acceptance test because it requires an Atlassian site and installation permissions.

Do not report test counts, accuracy, coverage or performance until the tests have actually run.
