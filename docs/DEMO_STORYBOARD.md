# Demo storyboard

Target duration: 4 minutes 30 seconds.

The video must be publicly visible on YouTube and must be shorter than five minutes. It must show the application running in Jira and demonstrate the full workflow.

Use a prepared Jira demo site with synthetic records created from the fixture scenarios. The video must include a live Jira read and a manager-approved Jira write.

## Scenario

A software team receives recurring customer reports about export timeouts, stale inventory values, delayed login codes and duplicate payment attempts.

Some customer issues already have a recorded engineering relationship. Other clusters have possible text matches. A few clusters have no matching engineering work in the selected engineering project and analysis period.

The manager wants to understand the findings and distribute uncovered problem clusters across the team.

## Timeline

| Time | Demonstration | What it proves |
|---|---|---|
| 0:00–0:20 | State the manager's problem and open Engineering Flow Orchestrator from Jira global navigation | Clear audience and use case |
| 0:20–0:55 | Select the customer and engineering projects, run a live Jira analysis | Real Forge and Jira integration |
| 0:55–1:35 | Show recurring clusters and their explanations | Actual text analysis |
| 1:35–2:05 | Compare one confirmed link, one possible match and one no-match cluster | Correct evidence classification |
| 2:05–2:45 | Open developer history and current assigned-work indicators | Transparent assignment evidence |
| 2:45–3:20 | Review recommended owners across uncovered clusters, change one owner and select a single cluster for approval | Allocation and manager control |
| 3:20–3:55 | Preview the execution pack and approve one cluster | No write before confirmation |
| 3:55–4:20 | Open the created Jira issue and show customer issue links | End-to-end completion |
| 4:20–4:30 | State the limitations and close | Honest product positioning |

## Suggested narration

### Opening

Customer-facing problems arrive as separate issues, while engineering work is tracked in another project. Managers need to understand whether recurring reports already have engineering work, who has relevant recorded assignment history and how to distribute problems that still need an owner.

Engineering Flow Orchestrator brings that information into one Jira workflow.

### Analysis

I have selected the customer-facing project and the engineering project. The application retrieves the issues available to my Jira account and groups similar customer reports.

Each cluster includes representative issue keys and an explanation of the text that connects the reports.

### Relationship review

This export cluster has a recorded Jira relationship to ENG-201. That confirms a relationship, not that the issue is resolved.

The inventory cluster has a possible text match to ENG-202, but no recorded link. The payment cluster has no matching engineering work found in the selected engineering data.

### Allocation

For uncovered clusters, the application checks relevant historical assignments and current assigned-work indicators.

The recommendation is based on recorded Jira evidence. It does not claim to measure expertise or actual availability.

I can change the suggested owner before creating any work.

### Approval

Here is the issue preview. It includes the problem summary, supporting customer issue keys, relationship findings and developer evidence.

No Jira write has happened yet. I will approve this one cluster now. Other clusters can be submitted in separate approval requests.

### Result

The application created the engineering issue, assigned the selected owner and linked the supporting customer issues. The execution pack is available in the new issue.

### Closing

Engineering Flow Orchestrator helps managers turn recurring customer problems into explainable and assigned engineering work, while keeping the final decision under human control.

## Recording checklist

- Use a browser window at a readable resolution.
- Sign in before recording.
- Close unrelated tabs and notifications.
- Keep the Jira project keys and issue details readable.
- Show the app retrieving live Jira data.
- Show the manager changing an owner.
- Show the explicit approval action.
- Show the created Jira issue and its linked customer issues.
- Do not display access tokens, email addresses or private customer information.
- Do not use copyrighted music or third-party logos without permission.
- Upload the video to YouTube with Public visibility.
- Confirm the uploaded video is shorter than five minutes.
- Test the public video link in a signed-out browser.

## Fallback

If a live API response is slow, use the prepared demo site with the same synthetic records. Do not replace the application with screenshots or a recording of precomputed results.

If a write fails, do not edit the video to imply success. Fix the issue or demonstrate the failure accurately and explain the limitation.
