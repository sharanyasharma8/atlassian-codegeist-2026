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

The source baseline is integrated on `main` at `0ff10f8e40983577faaabc104d51749fdb573457`; PRs #21, #28, #34, #32 and #23 are merged. PR #23 was merged from `a66aa5aca3c44b3502326bb37f415339f60e79d7` after Account 5's exact-head independent source/security PASS ([review](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/23#pullrequestreview-6443841173)).

Automated evidence is not demo footage:

- Application PR run [50830609951](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830609951): 176/176 on PR #23 head `a66aa5aca3c44b3502326bb37f415339f60e79d7`.
- Strict PR-head `integrated-release` run [50831283165](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50831283165): 176/176 on the same PR head, zero failures/skips.
- Forge platform run [50830610054](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830610054): 140/140 on the PR head; structural manifest validation passed, authenticated Forge CLI lint skipped.
- Post-merge main Application run [50841256170](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50841256170): 176/176 on `0ff10f8e40983577faaabc104d51749fdb573457` as a normal Application workflow, not a strict dispatch.

The strict PR-head pass is not a strict pass on final main. A new strict dispatch is required after this documentation PR merges. None of these workflows demonstrates installation, hosted storage, active indexes, a real Jira transaction or two-manager acceptance.

The video must be recorded from the actual installed Forge app in Jira. Fixture output, unit-test output, adapter mock responses, screenshots or slides are not substitutes for live app footage. Use only a non-production site and test identities authorized by the app owner. Do not include private customer data, credentials or account identifiers in the recording.

## Recording status

No public demo has been recorded or verified. No judge installation link has been issued and Devpost submission is not complete. Keep the storyboard target at **4 minutes 40 seconds** (including opening and closing) so the video remains below the official five-minute maximum. Record and publish only after authenticated Forge lint, authorized deployment, independent installation and live Jira acceptance have been completed. If any live step fails, state the failure accurately rather than editing the video to imply success.

