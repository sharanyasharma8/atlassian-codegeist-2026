# Demo storyboard

Target duration: 4 minutes 30 seconds. Keep the published YouTube video under five minutes, including any opening and closing material.

Show the actual production-installed Jira app and synthetic Jira data. Do not use slides, precomputed results or mock UI as a substitute for working functionality. Do not show credentials, private user data or real customer content.

## Before recording
Prepare two separate Jira projects and enough synthetic issues for the states you plan to show. The repository fixtures describe useful examples, but they are not automatically loaded into Jira. Confirm that the chosen data is visible to the Jira account used in the recording.

At minimum, verify that the analysis returns meaningful customer clusters and that the selected engineering project contains at least one actual linked issue and one unlinked possible candidate. Only show developer recommendations if the engineering project has relevant assignment history and assignable test users.

Only demonstrate creation, assignment, linking or recovery as completed live functionality if you have already tested that exact path on the installed app and inspected the resulting issue in Jira. Otherwise, show the approval preview and explain the manager approval gate without claiming that a write was completed.

## Timeline

| Time | Demonstration | What to show |
|---|---|---|
| 0:00–0:20 | Problem and audience | Customer reports and engineering work are split across Jira projects. |
| 0:20–0:50 | Open EFO and set scope | Select different customer and engineering projects and a lookback period. |
| 0:50–1:35 | Run analysis | Show the overview and recurring customer problem clusters. |
| 1:35–2:15 | Inspect coverage | Show one actual Jira relationship, one possible text match and one no-match result, if supported by the prepared data. Explain the difference. |
| 2:15–2:55 | Review allocation evidence | Show historical assignee issue keys and unresolved/overdue counts only if real Jira data supports them. Explain that these are evidence, not expertise or capacity. |
| 2:55–3:35 | Review a proposed change | Show one uncovered cluster, proposed owner, target issue details and execution-pack preview. Emphasise that analysis alone does not write to Jira. |
| 3:35–4:10 | Live approved result (optional) | Only if already acceptance-tested: approve one cluster, open the resulting Jira issue and inspect its assignee, issue links and execution pack. Otherwise use this time to explain the approval boundary and limitations. |
| 4:10–4:30 | Close | Summarise the value and state the key limitations. |

## Suggested narration
Customer-facing problems often arrive as separate Jira reports while engineering work is tracked elsewhere. EFO brings the reports together so an engineering manager can see recurring problems, inspect existing engineering coverage and make an informed allocation decision.

I select a customer-facing project and a separate engineering project. EFO retrieves the issues visible to my Jira account and groups similar reports into explainable problem clusters.

A confirmed relationship means Jira already records an issue link. A possible match is based on text similarity and needs human review. A no-match result applies only to the selected project and analysis period.

For uncovered clusters, EFO can show historical assignment evidence and current unresolved and overdue assigned-work indicators. These are limited signals, not proof of expertise or availability.

The manager reviews the suggested owner and the proposed engineering issue before approving any Jira write. The application keeps creation, assignment and linking outcomes separate, and its recovery logic is designed to avoid blindly creating a duplicate issue.

Engineering Flow Orchestrator helps teams turn recurring customer reports into explainable, manager-approved engineering work.

## Recording checklist
- Use a production-installed app on a Jira Cloud test site.
- Use synthetic test data and test users only.
- Show the actual app running in Jira.
- Keep issue keys and summaries readable.
- Show the project selection and analysis period.
- Show confirmed, possible and no-match states only when the prepared data truly supports them.
- Show assignment evidence only when real Jira changelog and workload data exists.
- Demonstrate approval and created issues only after verifying the live write path.
- Do not show credentials, private email addresses, account identifiers or unrelated tabs.
- Do not use copyrighted music or third-party marks without permission.
- Upload to YouTube with Public visibility.
- Keep the video shorter than five minutes and test the URL while signed out.
