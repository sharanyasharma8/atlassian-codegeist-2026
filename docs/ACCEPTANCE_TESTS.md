# Acceptance test plan

## Verification status

The accepted main baseline is commit `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`. Its Node 26 application workflow passed **74 tests, 74 passed and 0 failed** in [run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752). It includes PR #25's fixture analysis against independent ground truth.

The current feature branches have separate CI evidence:

- PR #21 current head `ba022a557e3a947a53a2f13a774e2c7eaab0e404`: **106/106** application tests and **9/9** contract tests, [runs 50776844402](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776844402) and [50776844434](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776844434). Account 5 has reported a P1 authorization finding on completed approval replay; these test results do not cover it.
- PR #28 head `b540b9473f7715d7bec47665643f5571a37f1ec1`: **115/115** application tests and **9/9** contract tests, [runs 50775506684](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50775506684) and [50775506760](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50775506760). The results are valid for that exact head, based on older PR #21 head `dd9c1da4b70025c3725b1b478b58cb34e45d8a02`. PR #21 has since advanced to `ba022a557e3a947a53a2f13a774e2c7eaab0e404`; PR #28 is now dirty against the latest backend (2 commits ahead, 1 behind) and must be rebased and rerun. Account 5 has reported three P2 adapter findings on this code head, plus a separate P2 completed-record retention finding on PR #21.
- PR #23 current head `cc837c66c521cf660edffdcc63d7af2f5f0e1ea0`: **106/106** application tests and **9/9** contract tests, [runs 50771301433](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771301433) and [50771301409](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771301409). PR #23 contains all seven commits from PR #20, including frontend approval validation. PR #20 is not a separate integration dependency and PR #23 still needs rebase after backend/adapter integration.

These are independent branch results, not one integrated count. None is a final combined application result on `main`. PR #32 common-workflow run [50776662993](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50776662993) on source head `38b1205196293a8e4e70c5e6088a7f53c3d411fd` passed **74/74 tests, 0 failed**. This validates the common workflow on the accepted-main source baseline. The frontend lint and regression tests were conditionally skipped because those feature files are not present on this main-based documentation branch. It is not combined application CI.

Account 5 has reported one P1 security finding and four P2 findings across PR #21 and PR #28. These cover completed-approval replay authorization, duplicate issue keys across search pages, unnecessary active-work descriptions, directional link retry preflight and indefinite retention of completed approval details. Account 5 has not issued a final QA approval verdict. Do not describe the application as fully integrated or judge-ready until the P1 and all four P2 findings are fixed or explicitly accepted by the product/data owner where applicable, retested, the feature branches are integrated in order, the common workflow passes on main, QA approves that exact candidate, and deployment and live Jira acceptance are verified.

## Test categories

### Fixture testing

Synthetic records under `fixtures/` exercise the analysis inputs and expected scenarios. `tests/fixtures.test.mjs` checks fixture integrity and ground-truth separation. The expected labels are evaluation references, not application results. Fixture tests do not connect to Jira.

### Unit and CI testing

The accepted main baseline can be run with:

    node --test tests/contracts.test.mjs src/engine/analysis.test.mjs tests/fixtures.test.mjs src/resolvers/core.test.mjs src/jira/adapter-core.test.mjs

After PRs #21, #28 and #23 are integrated, run the full local suite, including the three frontend regression tests, with:

    node --test tests/contracts.test.mjs src/engine/analysis.test.mjs tests/fixtures.test.mjs src/resolvers/core.test.mjs src/jira/adapter-core.test.mjs src/frontend/approval-validation.test.mjs src/frontend/approval-results.test.mjs src/frontend/execution-pack.test.mjs

PR #21 adds reservation, concurrency and recovery tests. PR #28 adds Jira adapter validation and actual-adapter-to-resolver regressions for duplicate markers and ambiguous create outcomes. PR #23 adds the frontend approval validation, result/reconciliation and execution-pack tests. PR #23 contains the full PR #20 commit series, so PR #20 is not required as a separate integration. PR #25 has merged and its fixture test compares calculated analysis output with separate ground truth.

The common `.github/workflows/app-module-tests.yml` workflow in PR #32 retains the frontend checks introduced in PR #23 while preserving README and docs path filters. It uses Node 26 and performs:

1. A Forge UI JSX bundle check when the frontend source is present.
2. An ESLint 10.17.0 undefined-variable check using `src/frontend/eslint.config.mjs` when the frontend source and configuration are present.
3. Syntax checks for `approval-validation.mjs`, `approval-results.mjs`, `execution-pack.mjs` and the ESLint configuration when present.
4. Shared contract, engine, fixture, resolver and Jira adapter syntax/test checks.
5. Conditional inclusion of all three frontend regression tests: `approval-validation.test.mjs`, `approval-results.test.mjs` and `execution-pack.test.mjs`.

The frontend lint and test entries are conditional while the source files are absent from the current main-based documentation branch. They execute after PR #23's frontend source is integrated. The earlier PR #32 **74/74** run validates the accepted-main code baseline, not the future combined application. The final count must come from the common workflow after all feature branches are integrated on main.

Unit tests use controlled inputs and storage/Jira request harnesses. They do not prove live Forge storage behavior or a Jira installation.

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
| A15 | The same Jira issue key is returned on overlapping search pages | Duplicate records are deduplicated by issue key; conflicting material fields make the source incomplete with a warning and cannot create a false uncovered result |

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
| B09 | Jira returns the same issue key on overlapping search pages | Duplicate source records are deduplicated before analysis; conflicting material fields produce an incomplete-source warning and cannot create a false uncovered result |
| B10 | A reverse directional Jira link already exists for an engineering/customer pair | The adapter does not treat the reverse orientation as the requested relationship and creates the exact requested direction |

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
| E07 | Active-work records are retrieved for workload counts | Request only the fields used by workload calculation and omit descriptions that are not consumed |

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
| F30 | Manager B repeats a completed approval created by manager A but cannot browse the target issue | Re-authorize the target issue in manager B's current-user Jira context and return a redacted already-processed result with no issue key, URL, assignment or link details when access is denied |
| F31 | A completed approval's detailed record is compacted under the retention policy | The durable tombstone still prevents a repeated approval from creating another Jira issue |
| F32 | Active-work issues are fetched for workload counts | The Jira request omits unused descriptions and retrieves only fields required for unresolved and overdue counts |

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

The automated application suite covers fixture integrity, text normalization and ADF extraction, clustering and matching, developer evidence and workload counts, request validation, incomplete coverage, approval gating, snapshot ownership/expiry, create/assign/link outcomes and idempotency recovery.

The complete live installation flow remains a manual acceptance test because it requires an Atlassian site and installation permissions.

Do not report test counts, accuracy, coverage or performance beyond the recorded workflow evidence.