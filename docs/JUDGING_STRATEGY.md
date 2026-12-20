# Judging strategy

The official Codegeist 2026 rules define a Stage One pass or fail assessment for theme fit and reasonable use of the required APIs and SDKs. Eligible submissions that pass Stage One are assessed against five equally weighted criteria.

This guide maps each criterion to evidence that Engineering Flow Orchestrator should show. It does not predict judge scores.

## 1. Technological Implementation

The application should demonstrate a working Forge integration and a non-trivial Jira workflow.

Show:

- A live read from the selected customer and engineering projects.
- Bounded issue retrieval using Jira enhanced JQL search.
- Text normalization and clustering from issue summaries and descriptions.
- A cluster explanation based on actual input records.
- A real Jira relationship shown separately from a text-based possible match.
- Historical assignee evidence from changelog assignee transitions.
- Raw unresolved and overdue assigned-work counts.
- A recommendation with its supporting issue keys.
- A manager-approved create, assign and link operation.
- Correct handling of partial write failure and retry.

Avoid:

- Precomputed dashboard results.
- Hardcoded cluster classifications.
- A video-only prototype.
- Treating a text match as an actual Jira link.
- Claiming a write succeeded when one of its operations failed.

## 2. Design

The product should feel like a coherent Jira manager workflow.

Show:

- Clear source and target project selection.
- A visible analysis period.
- Distinct confirmed, possible and no-match states.
- A direct route from a cluster to its supporting issues.
- Clear explanations for assignment recommendations.
- Raw assigned-work indicators with their scope.
- An editable owner before approval.
- A readable issue preview.
- Useful loading, empty, permission and error states.

Avoid:

- A general-purpose analytics dashboard that hides the action.
- A developer leaderboard.
- Unsupported expertise or capacity scores.
- A write button that does not explain what will be created.

## 3. Potential Impact

Use one specific manager scenario.

A team has recurring customer reports. Some reports already have an engineering relationship, some have only a possible candidate and others have no matching work in the analyzed projects and period. The manager needs to decide which uncovered clusters should become engineering work and who should receive each one.

Show:

- The customer issues that form each cluster.
- The existing engineering relationship or possible match.
- The number and priority of linked customer issues.
- The assignment history used by the recommendation.
- The current assigned-work indicators.
- The result of the manager-approved Jira write.

Impact evidence must be reported honestly. Counts from synthetic data demonstrate product behavior, not real customer impact. Do not claim time savings or improved resolution rates unless they have been measured in a documented test.

## 4. Innovation and Idea

The differentiating workflow is the transition from recurring customer evidence to an explainable engineering allocation.

The product must combine:

- Problem clusters with visible evidence.
- Confirmed Jira relationships.
- Possible engineering matches.
- No-match results scoped to the analyzed data.
- Historical assignment evidence.
- Current assigned-work indicators.
- One editable primary owner per independent cluster.
- One manager-approved engineering issue per approved cluster.

The innovation is not that the app uses TF-IDF or creates Jira issues. It is the way these evidence types are kept separate and combined to support a manager's allocation decision.

Do not claim that the application discovers root causes, measures expertise or predicts developer availability.

## 5. Presentation

The demonstration should show the actual application working on Jira.

Recommended sequence:

1. Explain the manager's problem.
2. Select the two Jira projects and run a live analysis.
3. Inspect a confirmed relationship, a possible match and a no-match cluster.
4. Review the cluster explanation.
5. Inspect historical assignment evidence and assigned-work counts.
6. Edit the recommended owner.
7. Preview the engineering issue and execution pack.
8. Explicitly approve the write.
9. Open the created issue and show its customer issue links.

Aim for approximately four minutes and thirty seconds. Keep the video under five minutes and make it publicly visible on YouTube.

## Official judging source

[Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules)
