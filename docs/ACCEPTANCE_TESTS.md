# Acceptance test plan

## Status

This is the Account 5 acceptance plan. The repository currently has no application source, package manifest or shared resolver contract. The cases below are test requirements, not a report of completed application tests.

Once the shared interfaces are available, convert the applicable cases into automated tests using the approved test directory and existing test runner. Do not add dependencies or change the Node runtime to make this plan runnable.

## Test data

Use the synthetic records in `fixtures/`.

The ground-truth file is an evaluation reference only. Do not pass its expected clusters or classifications into the analysis functions.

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

| ID | Scenario | Expected result |
|---|---|---|
| F01 | Manager only runs analysis | No Jira write API is called |
| F02 | Manager edits the recommended owner | Preview reflects the edited owner |
| F03 | Manager edits the issue summary or description | Preview reflects the edited content |
| F04 | Manager cancels the preview | No Jira write API is called |
| F05 | Manager approves one uncovered cluster | Exactly one engineering issue is created for that cluster |
| F06 | Manager approves multiple independent clusters | One issue is created per approved cluster, not arbitrary subtasks |
| F07 | Handoff is created | Supporting customer issue keys and evidence appear in the execution pack |
| F08 | Issue creation fails | No issue-link request is sent and the error is shown |
| F09 | Issue creation succeeds but assignment fails | Created issue key is preserved and the assignment failure is visible |
| F10 | Issue creation succeeds but one link fails | Partial result identifies successful and failed links |
| F11 | Manager retries failed links | Existing engineering issue is reused |
| F12 | Manager submits the same cluster twice | Duplicate protection prevents a second engineering issue |
| F13 | Link type is unavailable | No unverified relationship is claimed |
| F14 | User lacks Create Issues permission | No create request is treated as successful |
| F15 | User lacks Link Issues permission | Issue creation result is preserved and linking failure is explained |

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

After the shared implementation contract is available, the smallest useful automated suite should cover:

1. Fixture integrity and ground-truth separation.
2. Text normalization and ADF extraction.
3. Clustering, explanation and ambiguous examples.
4. Confirmed links versus possible matches versus no match.
5. Historical assignee reconstruction.
6. Workload counts and overdue calculations.
7. Recommendation evidence and assignability.
8. Approval gating.
9. Create, assign and link success and failure paths.
10. Duplicate confirmation protection.

The complete live installation flow remains a manual acceptance test because it requires an Atlassian site and installation permissions.

Do not report test counts, accuracy, coverage or performance until the tests have actually run.
