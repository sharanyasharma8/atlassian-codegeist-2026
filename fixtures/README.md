# Synthetic Jira fixtures

These files contain synthetic Jira REST-style records for Engineering Flow Orchestrator.

They do not contain customer data or real employee information. All issue keys, names, account IDs, descriptions and dates are fictional.

## Files

| File | Purpose |
|---|---|
| `customer-issues.json` | Customer-facing issues returned by a Jira search |
| `engineering-issues.json` | Current engineering issue candidates |
| `engineering-changelogs.json` | Jira-style changelog records for assignment history and other changes |
| `historical-assignment-context.json` | Older engineering issues available only as historical assignment context |
| `active-work.json` | Current unresolved assigned work in the engineering project |
| `developers.json` | Synthetic Jira user records |
| `ground-truth.json` | Human-labelled expected clusters and evidence, kept separate from analysis input |

## Intended scenarios

- Large CSV export timeouts have a confirmed Jira relationship to ENG-201.
- Inventory sync complaints have ENG-202 as a possible text match, but no recorded link.
- Delayed login-code complaints have ENG-203 as a possible text match, but no recorded link.
- Payment retry complaints have no matching engineering issue in the current candidate set.
- Duplicate billing webhook complaints have no matching engineering issue in the current candidate set.
- Invoice PDF access and bulk import progress are singleton controls. They should not be merged into the recurring export cluster.
- The bulk import progress wording is intentionally close to export and upload terminology. It is a false-positive control.
- Profile avatar and notification preference reports are unrelated controls.
- ENG-310 and ENG-311 are older assignment context. They are outside the current engineering match window.

## Important separation

The analysis input files must be passed to the same normalization, clustering, matching and recommendation functions used for live Jira responses.

Do not load `ground-truth.json` into the analysis pipeline. It is an evaluation reference only.

Do not return the expected clusters or classifications directly from the fixture loader. A fixture run should calculate its output from the issue and changelog records.

The labels in `ground-truth.json` are intended for comparison with actual application output. They are not measured model results.

## Assignment history\n\nThe changelog fixtures include assignee field transitions with both `from` and `to` account IDs. The adapter should retain both previous and new assignees with the transition timestamp. The changelog author is not a substitute for the assignee value.\n\n## Jira data shape

The issue files use the Jira REST v3 search envelope with an `issues` array. Issue descriptions use Atlassian Document Format. Issue relationship examples use the `issuelinks` field.

The changelog file uses issue keys as map keys and contains Jira-style `values` arrays.

The fixtures are not an import file for Jira. A demo-data adapter or a separate approved seeding procedure is needed to make them available in a demo environment.
