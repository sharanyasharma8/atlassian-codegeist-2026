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
| 4:05–4:35 | Show a controlled post-create failure, then retry the same saved approval. Keep the exact engineering issue key visible before and after recovery. | Partial status, persisted issue key, one create only, unfinished stages resumed, same issue completed |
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

Use a dedicated cluster and an approved, controlled failure on a non-production Jira site. The failure must occur after Jira has created the engineering issue and after the application has saved that issue key.

1. Approve the cluster once. Capture the engineering issue key returned by the first create (for example, `ENG-99` in the controlled adapter test). The application must persist this key before assignment and customer-link work continues.
2. Cause one post-create stage, such as assignment or one customer issue link, to fail once. Show the saved approval in its partial state and keep the same issue key visible. Open that key in Jira to verify the issue already exists.
3. Invoke recovery for that same saved approval and unchanged intent. Do not start a new approval, select a new cluster or press a create action again. Recovery must resume against the saved issue key.
4. Verify that only unfinished assignment/link work is retried, completed links are not duplicated, and the final completed result still points to the exact same engineering issue key. The controlled request trace must show one issue-create request total and no second create.
5. If the original create outcome is ambiguous or duplicate idempotency markers are found, do not run ordinary retry. Show that the operation is held for reconciliation instead.

Demonstrate this as live Jira behavior only after the controlled recovery acceptance test passes on the installed non-production app. Until then, narrate it as an implementation behavior and state that live recovery remains unverified.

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

Account 5's previous independent integrated source/security **PASS** is for disposable PR #44 candidate `151fe39cf6aba01414ee8dcd4dcddbfbf5c78124` and its pinned inputs only. It is not an approval of a newer candidate.

The newer disposable PR #49 candidate is at exact SHA `8505ef63c8849644f3176f8aabba78e9054fada6`. Its application workflow [50808355862](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808355862) and Forge platform validation workflow [50808356127](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808356127) both completed successfully. Account 5 recorded a candidate-specific source-review PASS on that exact SHA in [comment 6441613733](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/49#issuecomment-6441613733). The PR-event application run did not execute PR #32's manual strict integrated-release preflight; authenticated Forge CLI lint was skipped. This candidate PASS is not final main-branch release approval.

These are software workflow results, not live Forge/Jira acceptance. Deployment, real Custom Entity Store persistence/index activation, scheduled retention, the two-manager Jira permission path and live same-key recovery remain outstanding. The public demo must show the installed app and actual Jira behavior, not test output or fixture output.

## Recording status

The recording has not been made. No public YouTube URL is available. Record only after authenticated Forge validation, deployment, independent installation and live acceptance have completed. If the live workflow fails, fix it or describe the failure accurately. Do not edit the recording to imply success.
