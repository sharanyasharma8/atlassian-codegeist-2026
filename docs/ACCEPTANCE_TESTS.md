# Acceptance test plan

## Verification status

Keep test evidence attached to its exact source and commit. These are independent results, not cumulative.

### Accepted main baseline

Accepted main commit 0032b9b6a2bd5801e047a15c964c8cefe74dd6c5 passed **74/74 tests, 0 failed** in [run 50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752).

### Independent feature branch results

- PR #21 backend head e473f9093499dc9fbf11b01abafcbe17e32b090b: **109/109 application** and **9/9 contract**, [runs 50788784450](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788784450) and [50788784443](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788784443). Resolver-side completed-replay visibility preflight and 90-day tombstone behavior pass branch tests. Account 5 has not issued a fresh independent verdict. The real adapter method is absent from PR #28. A no-issue-key pre-creation reservation privacy scenario is under investigation pending Account 2 reproduction/correction.
- PR #28 adapter head d5bcc289d2480d2fd789bd565203023e29c8185c: **118/118 application** and **9/9 contract**, [runs 50787139936](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787139936) and [50787140321](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50787140321). Implementation is present, QA coverage incomplete: no identical/conflicting duplicate-page regression, no active-work actual-request field assertion, and the reverse-direction link regression uses symmetric Relates rather than an asymmetric type. The agreed visibility adapter method is also absent. The branch is based on old PR #21 head dd9c1da4b70025c3725b1b478b58cb34e45d8a02, not current e473f909..., and is unmergeable until rebase and retest.
- PR #23 frontend head b420d590279d9f5d9e8b23a63b02530491577fac: **110/110 application** and **9/9 contract**, [runs 50788489433](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788489433) and [50788489487](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50788489487). JSX build, frontend ESLint and the three frontend regression files passed. An intermediate duplicate-declaration build failure was fixed before this head. PR #23 contains all seven PR #20 commits. Its redacted-result UI is presentation only and does not implement the backend adapter method.

### Temporary integrated QA candidate and Account 5 verdict

Account 5's final independent verdict on temporary QA PR #36 remains:

**VERDICT: FAIL — release is not approved.**

The exact candidate was 407aab5e85d92404c98f6201872aa07f8748e541, based on main 0032b9b6a2bd5801e047a15c964c8cefe74dd6c5. It combined PR #21 head ba022a557e3a947a53a2f13a774e2c7eaab0e404, PR #28 head b540b9473f7715d7bec47665643f5571a37f1ec1, PR #23 head cc837c66c521cf660edffdcc63d7af2f5f0e1ea0 (including PR #20), and PR #32 docs/CI snapshot 2da3b767a7079ad7448746fc9ff8b9072fcc2e81.

[Combined workflow run 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876) passed **150/150 tests, 0 failed, 0 skipped**. JSX bundling, frontend ESLint, backend/shared syntax and the combined contract, engine, fixture, resolver, adapter and frontend test groups all succeeded. PR #36 was closed unmerged.

The 150-test run is not the accepted-main 74-test baseline, not the sum of independent branch runs and not the latest PR #21/#28/#23 heads. It used the older component snapshots, before the latest backend visibility/retention work, adapter changes and frontend privacy hardening. Passing tests did not clear the security or adapter findings. Account 5 has not issued a fresh verdict on those later heads.

### PR #32 docs-only and PR #34 platform validation

PR #32 docs-only head 707e8a32c68ad4191aaa31369d1c5432378d9ba3 passed **74/74 tests, 0 failed, 0 skipped** in [run 50792919244](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792919244). The existing `src/frontend/index.jsx` was present and its JSX bundle check passed. The ESLint config, three frontend helper modules and three frontend regression files were absent; ESLint was skipped and the test command did not include frontend regression suites.

PR #34 remains draft at head 3e1b5aad4fd786bed34330de29ac5af07e417358, based on old PR #21 head ba022a557e3a947a53a2f13a774e2c7eaab0e404, not current e473f909.... Its successful [platform workflow run 50786240549](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50786240549) passed structural manifest validation and 105/105 application tests. The authenticated Forge CLI lint step and enforcement step were **skipped** because FORGE_EMAIL and FORGE_API_TOKEN were not configured. Authenticated lint, Forge deployment, independent Jira installation and live Jira acceptance remain unverified.

### Findings and current disposition

- **P1 completed approval replay:** PR #21 resolver-side visibility preflight and redacted response pass branch tests, but Account 5 has not re-issued an independent verdict and the real adapter method remains absent from PR #28. End-to-end current-user visibility is unverified.
- **P1 pre-creation reservation privacy:** when no issue key exists, the target-issue visibility read cannot run. Account 4 identified possible leakage of reservation or saved intent details in pending/conflict responses. This is under investigation pending Account 2 reproduction/correction.
- **P1 Forge/live acceptance:** PR #34's successful structural workflow skipped authenticated Forge lint. Deployment, independent installation, live Jira reads/writes, issue-level security, storage and recovery have not been verified.
- **P2 duplicate issue keys across pages:** implementation is present, but required identical/conflicting overlapping-page tests are missing. QA coverage incomplete.
- **P2 active-work descriptions:** implementation is present, but the actual request-field assertion that description is omitted is missing. QA coverage incomplete.
- **P2 reverse directional links:** implementation is present, but the reverse-link test uses symmetric Relates rather than an asymmetric link type. QA coverage incomplete.
- **P2 completed-record retention:** PR #21 implements 90-day detail retention and durable tombstone compaction. The branch regression passes, but Account 5 re-review, project/data-owner approval and live Custom Entity Store/scheduled-trigger validation remain outstanding.
- **P2 stale PR #28 base:** PR #28 still targets old backend head dd9c1da..., while PR #21 is at e473f909.... Rebase the adapter delta, add the missing regressions and rerun both workflows.

### Strict integrated-release validation

The consolidated application workflow retains conditional file inclusion for ordinary development. PR #32 adds a manual workflow_dispatch input named integrated-release. In that mode, a required-file preflight fails before tests if any frontend source/helper/test, frontend ESLint config, contract, engine, fixture, resolver or adapter file is missing. The test step then uses a fixed mandatory list containing approval-validation, approval-results, execution-pack, contracts, engine, fixtures, resolver and adapter suites. JSX bundling and ESLint/no-undef also run. No required suite can be silently omitted.

This strict mode is configured but has not yet been executed on an integrated candidate. After the feature branches are assembled, run the Application module tests workflow against the exact candidate ref with validation_mode set to integrated-release. Record the candidate SHA, run URL, test count and skipped-step list. A successful docs-only 74-test run is not a substitute.

Do not interpret 150/150 as security, retention, Forge or live Jira acceptance. The final verdict on candidate 407aab5 remains FAIL.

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

The frontend lint and test entries are conditional while the source files are absent from the current main-based documentation branch. They execute after PR #23's frontend source is integrated. The refreshed PR #32 docs-only head `2e7664ddbcb9cca1f294117bd11ac38eee1d6b2d` passed **74/74 tests, 0 failed, 0 skipped** in [run 50789736996](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50789736996). That run validates the docs-only checkout with the accepted-main feature set; it is not the future combined application result. The final integrated count must come from the common workflow after all feature branches are integrated on main.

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