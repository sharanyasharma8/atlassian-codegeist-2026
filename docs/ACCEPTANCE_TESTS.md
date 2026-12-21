# Acceptance test plan

## Verification status

Keep test evidence attached to its exact source and commit. These results are independent, not cumulative.

### Accepted main baseline

Accepted main commit `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5` passed **74/74 tests, 0 failed** in [run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752). This is the accepted-main baseline only.

### Current independent feature and platform results

- **PR #21 backend**, head `d5d529c7e231ae370d8d61675a953f3f9722a747`: **115/115 application** and **9/9 shared-contract tests**, [runs 50792512683](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792512683) and [50792512665](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792512665). Account 5's independent review marks resolver/security logic PASS, not final release sign-off. The no-key privacy correction uses immutable `originatingAccountId`; issue-key visibility checks fail closed; tests cover completed, pending/conflict, claim-loser and expired-reservation denial paths.
- **PR #28 adapter**, head `bc42fed71d628bdef9f5f7a191576f63b9219352`: **138/138 application** and **9/9 shared-contract tests**, [runs 50796737682](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796737682) and [50796737571](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796737571). The current-user visibility API and direct 200/403/404/network/5xx/malformed-response tests pass. Account 5 marked the duplicate-page, active-work field and asymmetric `Blocks` direction regression areas PASS. One real adapter-to-resolver visibility-denial regression remains outstanding; PR #28 is still based on the old backend and is unmergeable pending rebase.
- **PR #23 frontend**, head `596f95f0e8dcab1f005152127724096b97d09bad`: **111/111 application** and **9/9 shared-contract tests**, [runs 50796368064](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368064) and [50796368253](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368253). JSX bundling, frontend ESLint and all three frontend regression suites passed. Account 4 confirmed the no-key redaction response follows the sanitizer; Account 5's frontend privacy review is PASS. PR #23 remains draft.
- **PR #34 platform**, head `9f61602b613515690944205d5fd533ebf602071d`: [run 50796467950](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796467950) passed `npm ci`, structural manifest checks and **115 application tests, 0 failed, 0 skipped**. Authenticated Forge CLI lint was explicitly skipped because credentials were unavailable. The draft `efo-approval` entity schema lacks `originatingAccountId: string`, and the PR is based on an older backend head.
- **PR #32 docs and workflow**, documentation revision `d98b1c270fcadd4d27387737dd90a3c0058524b5`: [run 50798713578](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50798713578) passed **74/74**. The JSX bundle passed. The required-file integrated-release preflight was skipped because the event was `pull_request`, not `workflow_dispatch`. The ESLint config and all three frontend helper/test pairs were absent. The executed test list contained contracts, engine, fixtures, resolver and adapter only. Later PR #32 changes are documentation-only; this run is not final frontend or integrated-release verification.

### Corrected security and QA disposition

- **Backend privacy and replay authorization: PASS at resolver level.** The exact no-key cross-manager path returns only `{ clusterId, status: "completed", alreadyProcessed: true, redacted: true }` in `created[]`, with no same-cluster companion pending, failure or conflict detail. Immutable `originatingAccountId` remains authoritative through lease recovery. Existing issue detail is disclosed only for an exact plain `{ visible: true }` result from the current-user adapter. Account 5 reviewed the final PR #21 head as PASS.
- **Adapter visibility and P2 regressions: PASS at adapter level.** The adapter performs a read-only current-user issue GET selecting only `key`, validates the response key and handles denied or inconclusive responses without exposing issue details. Duplicate-page handling, active-work request fields and asymmetric direction/idempotency tests are present and reviewed PASS by Account 5.
- **Frontend redacted-result presentation: PASS at branch level.** The frontend sanitizes the minimal response before building its view model and suppresses same-cluster issue-specific information. Account 4 confirmed the no-key contract; Account 5 reviewed the frontend privacy change as PASS.
- **End-to-end visibility integration: BLOCKED.** PR #28 still needs rebasing on PR #21 and one test that wires the real adapter into resolver handlers, returns a current-user 403/404 for another manager and asserts the exact redacted response.
- **Retention and platform behavior: PARTIALLY VERIFIED.** Backend unit tests cover 90-day detail retention, tombstone shape and cursor handling. Project/data-owner approval and real Forge Custom Entity Store/index/scheduled-trigger behavior remain unverified.
- **Manifest integration: BLOCKED.** PR #34 has a draft manifest and lockfile but remains based on an older backend. Its `efo-approval` entity is missing `originatingAccountId: string`.

### Historical integrated QA candidate and Account 5 verdict

Account 5's final independent verdict on temporary PR #36 applies only to candidate `407aab5e85d92404c98f6201872aa07f8748e541`:

- The candidate used older backend `d5d529c7e231ae370d8d61675a953f3f9722a747`, adapter `b540b9473f7715d7bec47665643f5571a37f1ec1`, frontend `cc837c66c521cf660edffdcc63d7af2f5f0e1ea0` and docs/CI `2da3b767a7079ad7448746fc9ff8b9072fcc2e81`.
- [Run 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876) passed **150/150 tests, 0 failed, 0 skipped**.
- Account 5's verdict was **FAIL — release not approved**. PR #36 was closed unmerged.

Preserve that historical verdict. It is not a verdict on the latest independent branch heads and does not replace a review of the next combined candidate.

### PR #32 strict integrated-release validation

The consolidated application workflow has a manual `workflow_dispatch` input `validation_mode=integrated-release`. Strict mode requires every frontend and backend source/test file, then runs JSX bundling, ESLint/no-undef and eight fixed suites: approval validation, approval results, execution pack, contracts, engine, fixtures, resolver and adapter. Missing files fail preflight instead of silently omitting suites.

Strict mode has not been run. No valid current combined candidate contains the frozen backend, rebased adapter, frontend and corrected platform manifest. The later audit branch `audit/account5-integrated-qa-20261221` at `237a91c61310f4bbdf8e9f1b710c43d403878348` is not a candidate: its resolver/adapter source differs from the latest branches, it has no root manifest, and its application workflow [50771644283](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50771644283) failed. Do not run release validation against it.

A successful docs-only 74-test run or the historical 150-test result is not a substitute for strict validation on the exact final candidate. Record the candidate SHA, workflow run, test count and skipped-step list when that dispatch is run.

## Test categories

### Fixture testing

Synthetic records under `fixtures/` exercise the analysis inputs and expected scenarios. `tests/fixtures.test.mjs` checks fixture integrity and ground-truth separation. The expected labels are evaluation references, not application results. Fixture tests do not connect to Jira.

### Unit and CI testing

The accepted main baseline can be run with:

    node --test tests/contracts.test.mjs src/engine/analysis.test.mjs tests/fixtures.test.mjs src/resolvers/core.test.mjs src/jira/adapter-core.test.mjs

After PR #21, rebased PR #28, PR #23 and corrected PR #34 are integrated into one candidate, run the full local suite, including all three frontend regression tests, with:

    node --test tests/contracts.test.mjs src/engine/analysis.test.mjs tests/fixtures.test.mjs src/resolvers/core.test.mjs src/jira/adapter-core.test.mjs src/frontend/approval-validation.test.mjs src/frontend/approval-results.test.mjs src/frontend/execution-pack.test.mjs

PR #21 adds reservation, concurrency and recovery tests. PR #28 adds the direct Jira visibility adapter tests, duplicate-page/field-minimization/directional-link regressions and actual-adapter-to-resolver tests for duplicate-marker and ambiguous-create recovery. The additional real-adapter-to-resolver visibility-denial regression is still required after PR #28 is rebased onto PR #21. PR #23 adds the frontend approval validation, result/reconciliation and execution-pack tests. PR #23 contains the full PR #20 commit series, so PR #20 is not required as a separate integration. PR #25 has merged and its fixture test compares calculated analysis output with separate ground truth.

The common `.github/workflows/app-module-tests.yml` workflow in PR #32 retains the frontend checks introduced in PR #23 while preserving README and docs path filters. It uses Node 26 and performs:

1. A Forge UI JSX bundle check when the frontend source is present.
2. An ESLint 10.17.0 undefined-variable check using `src/frontend/eslint.config.mjs` when the frontend source and configuration are present.
3. Syntax checks for `approval-validation.mjs`, `approval-results.mjs`, `execution-pack.mjs` and the ESLint configuration when present.
4. Shared contract, engine, fixture, resolver and Jira adapter syntax/test checks.
5. Conditional inclusion of all three frontend regression tests: `approval-validation.test.mjs`, `approval-results.test.mjs` and `execution-pack.test.mjs`.

The frontend lint and test entries remain conditional in ordinary development mode. PR #32 now provides manual `workflow_dispatch` input `validation_mode: integrated-release`. It fails if any required frontend entry/helper/test, ESLint configuration or backend suite file is absent, then runs JSX bundling, ESLint/no-undef and a fixed mandatory list containing approval validation, approval results, execution pack, contract, engine, fixture, resolver and adapter tests. Strict mode has been added but has not yet been executed on an integrated candidate.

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