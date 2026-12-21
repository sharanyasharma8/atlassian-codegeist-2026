# Demo storyboard

Target duration: 4 minutes 40 seconds. Keep the final public YouTube video shorter than five minutes, including any opening or closing material.

The video must show the actual application running in Jira. Do not use slides, precomputed output or a mock interface as a substitute for working functionality. This storyboard is a recording plan; no public video has been recorded or verified yet.

## Scenario

Customer-facing teams receive recurring reports about export timeouts, stale inventory values, delayed login codes and duplicate payment attempts. The reports are stored as Jira issues. Engineering issues live in a separate project. Some customer reports already link to engineering work, some only resemble existing work, and other clusters have no qualifying match in the selected data.

A manager needs to understand the evidence, choose an owner and approve one engineering issue for an uncovered cluster.

## Timeline

| Time | Demonstration | Evidence to capture |
|---|---|---|
| 0:00–0:20 | Explain the fragmented customer and engineering workflow. Open Engineering Flow Orchestrator from Jira Apps navigation. | Audience, use case and working Jira app |
| 0:20–0:55 | Select one customer-facing project, one engineering project and a lookback period. Run analysis. | Live Jira project selection and retrieval |
| 0:55–1:25 | Show recurring customer clusters and the explanation for a cluster. | Calculated cluster membership and shared terms |
| 1:25–1:55 | Compare a confirmed Jira link, a possible text match and a no-match cluster. | Three distinct evidence states |
| 1:55–2:30 | Inspect developer evidence and assigned-work indicators. Explain the limits of those counts. | Historical assignee changes, unresolved count and overdue count |
| 2:30–2:50 | Change the recommended owner for one uncovered cluster. | Manager control over allocation |
| 2:50–3:25 | Select that single cluster, review issue type, link type, summary, linked customer issues and execution-pack preview, then explicitly approve. | One-cluster confirmation and write gate |
| 3:25–4:05 | Open the created engineering issue. Inspect the assignee, customer issue links and execution pack. | Live Jira write result |
| 4:05–4:35 | Show a controlled recovery example if it has passed live acceptance. Otherwise explain the code-level recovery behavior without presenting it as a live test. | Retry of unfinished assignment/link work, or explicit disclosure that live recovery is unverified |
| 4:35–4:40 | State limitations and close. | Honest positioning |

## Suggested narration

### Opening

Customer-facing problems arrive as separate Jira reports, while engineering work is tracked in another project. Managers need to see whether recurring reports already have engineering work, which matches are only text suggestions, and who has relevant recorded assignment history.

Engineering Flow Orchestrator brings this evidence into one Jira workflow.

### Analysis

I have selected one customer-facing project and one engineering project. The application retrieves the issues visible to my Jira account and groups similar customer reports within the selected lookback period.

Each cluster includes representative issues and an explanation based on the issue text.

### Relationship review

This cluster has a recorded Jira relationship to an engineering issue. That confirms a link, not that the customer problem is resolved.

This other cluster has a possible text match, but no recorded Jira link. The no-match result means no qualifying engineering candidate was found in the selected project and period. It does not claim that no related work exists elsewhere.

### Allocation

For uncovered clusters, the application reviews relevant historical assignee changes and current unresolved and overdue assigned-work counts. The historical issue keys show prior involvement. The counts show recorded work at analysis time. Neither proves expertise or availability.

I can change the suggested owner before approving work.

### Approval

I have selected one cluster. The preview shows the proposed engineering issue and the supporting customer issues. It also shows the execution pack that will be included in the issue description.

No Jira write has happened yet. I will approve this one cluster now. Additional clusters require separate approval requests.

### Result

The application returned the created engineering issue. I will open it to verify the selected assignee, the supporting customer issue links and the execution pack.

### Recovery

When a create has a known failure, the application may offer a safe retry only when the persisted creation state confirms the outcome is known and no reconciliation is required. When the create result is ambiguous or duplicate marker matches exist, the app blocks ordinary retry and requires manual reconciliation. Do not claim this recovery has been proven on a live Jira site until the controlled live acceptance test passes.

### Closing

Engineering Flow Orchestrator helps managers turn recurring customer reports into explainable engineering work while keeping the allocation and approval decision with the manager.

## Recording checklist

- Use the installed app on a prepared Jira Cloud test site.
- Show the actual app and live Jira data.
- Use synthetic test data only. Do not expose real customer data or personal information.
- Keep project keys, issue summaries and linked issue details readable.
- Show the manager changing the proposed owner and selecting one cluster.
- Show the explicit approval action and the created Jira issue.
- Verify the issue description, assignee and customer issue links in Jira.
- Demonstrate recovery only when the controlled failure scenario has passed live acceptance.
- Do not display credentials, tokens, private email addresses or unrelated browser tabs.
- Do not use copyrighted music, third-party trademarks or other material without permission.
- Upload the finished video to YouTube with Public visibility.
- Confirm the video is shorter than five minutes.
- Test the public video URL in a signed-out browser.

## Verification boundary

The backend, adapter, frontend and platform have separate green branch-level workflows and Account 5 review results. Those checks do not show that the assembled application has been deployed or works in a live Jira site. The strict integrated-release workflow must run against the exact combined candidate before reporting integrated CI. A public demonstration must show the installed app and real Jira behavior, not branch test output or precomputed fixture results.

## Recording status

The recording has not been made. No public YouTube URL is available. The app has not completed authenticated Forge lint, deployment, installation or live Jira acceptance. Record only after the app is installed on a prepared test site and the live workflow has been verified. If the live workflow fails, fix it or describe the failure accurately; do not edit the recording to imply success.
