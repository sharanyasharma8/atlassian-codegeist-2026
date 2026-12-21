# Judging strategy

This guide maps the Codegeist 2026 judging criteria to evidence the application should demonstrate. It does not predict judge scores or claim measured customer outcomes.

The official judging criteria are Technological Implementation, Design, Potential Impact, Innovation/Idea and Presentation. A submission must also meet the installation, video, project-description and setup-instruction requirements.

## 1. Technological Implementation

The project should demonstrate a working Forge application and a non-trivial Jira workflow.

The installed application should show:

- A Jira global page implemented with Forge UI Kit.
- Resolver calls for project options, creation metadata, analysis and manager approval.
- Jira REST operations made in the current user's context.
- Bounded issue retrieval with explicit incomplete-coverage warnings.
- Text normalization, TF-IDF similarity, cosine comparison and customer issue clustering.
- A real Jira issue relationship shown separately from a text-based possible match.
- Historical assignee evidence derived from changelog assignee changes.
- Raw unresolved and overdue assigned-work counts.
- A manager-approved issue create, assignment and customer issue-link operation.
- A persisted approval outcome and safe recovery behavior.

CI and unit tests are useful supporting evidence, but they do not replace a working Forge deployment, installation or live Jira test.

## 2. Design

The product should feel like a coherent Jira manager workflow.

Demonstrate:

- Clear customer and engineering project selection.
- A visible analysis lookback period.
- Distinct confirmed, possible and no-match states.
- Cluster membership and explanation.
- Historical assignment evidence linked to actual engineering issue keys.
- Assigned-work indicators with project scope and analysis timestamp.
- An editable owner before approval.
- A readable issue summary and execution-pack preview.
- One cluster selected for each approval request.
- Clear loading, empty, permission, partial-failure and reconciliation states.

The UI should never imply that analysis has already created Jira work or that a partial operation completed successfully.

## 3. Potential Impact

Use one concrete manager scenario.

Customer support receives recurring reports about a service problem. Engineering tracks bugs and tasks in another Jira project. Some recurring reports already have a recorded engineering relationship, some have a text-based candidate and others have no qualifying match in the analyzed project and period.

The manager needs to understand the evidence, decide which uncovered cluster should become engineering work and select an owner.

Show:

- The customer reports that form the cluster.
- The recorded Jira relationship or possible match.
- A no-match result scoped to the selected data.
- Historical assignment evidence for the recommended developer.
- Current assigned-work indicators for the team.
- The manager changing the owner and approving one cluster.
- The created issue and supporting customer issue links.

Impact evidence must be reported honestly. Counts from synthetic data demonstrate product behavior, not real customer impact. Do not claim time savings, reduced backlog or improved resolution rates unless they have been measured in a documented test.

## 4. Innovation and Idea

The differentiating workflow is the transition from recurring customer evidence to an explainable engineering allocation.

The app combines:

- Problem clusters with visible evidence.
- Confirmed Jira relationships.
- Possible engineering matches.
- No-match results limited to the analyzed project and period.
- Historical assignee evidence.
- Current assigned-work indicators.
- An editable owner with a human approval gate.
- Persisted create, assignment and link outcomes with conservative recovery.

Do not describe text similarity as root-cause detection. Do not describe assignment history as expertise or assigned-work counts as availability.

## 5. Presentation

The public demonstration should show the actual app functioning in Jira and should remain shorter than five minutes.

Recommended sequence:

1. Explain why recurring customer problems are fragmented across projects.
2. Select a customer-facing project, engineering project and lookback period.
3. Run a live analysis and inspect the recurring clusters.
4. Compare a confirmed Jira link, a possible match and a no-match result.
5. Review assignment history and unresolved/overdue counts.
6. Change the recommended owner for one uncovered cluster.
7. Preview the engineering issue and execution pack.
8. Approve the one-cluster request.
9. Open the created issue and verify the owner, description and customer issue links.
10. Show safe recovery only if a controlled live recovery case has passed acceptance. Otherwise describe it as an implementation behavior and state that live recovery remains unverified.

Do not substitute fixture output, screenshots or slides for the working application.

## Integrated source and release evidence

All five integration PRs (#21, #28, #34, #32 and #23) are merged. Current `main` is `0ff10f8e40983577faaabc104d51749fdb573457`. PR #23 source head was `a66aa5aca3c44b3502326bb37f415339f60e79d7`; Account 5 recorded an exact-head independent source/security **PASS** ([review](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/23#pullrequestreview-6443841173)). This source review does not certify live Forge deployment, hosted storage or Jira tenant acceptance.

### Automated validation

- Application PR run [50830609951](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830609951): **176/176** on PR #23 head `a66aa5aca3c44b3502326bb37f415339f60e79d7`.
- Manual strict `workflow_dispatch` run [50831283165](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50831283165): **176/176** on PR #23 head `a66aa5aca3c44b3502326bb37f415339f60e79d7`, with `validation_mode=integrated-release`. Required-file preflight, structural manifest validation, JSX build, ESLint/no-undef, syntax checks and all eight suites passed.
- Forge platform run [50830610054](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830610054): **140/140** on PR #23 head `a66aa5aca3c44b3502326bb37f415339f60e79d7`; structural manifest validation passed. Authenticated Forge CLI lint was skipped.
- Post-merge main Application run [50841256170](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50841256170): **176/176** on `0ff10f8e40983577faaabc104d51749fdb573457` as a normal push-triggered Application workflow.

The strict PR-head result and the normal post-merge main result are separate. There is no strict integrated-release result on `0ff10f8e40983577faaabc104d51749fdb573457`, and the final-main strict run must be performed after this documentation PR merges. Do not infer strict release qualification from the normal main Application result.

### Release blockers

The project remains **BLOCKED / NOT READY FOR JUDGING** until the following have direct evidence:

1. Authenticated Forge CLI lint with protected credentials.
2. Strict integrated-release workflow dispatch on final main after this docs PR merges.
3. Explicitly authorized non-production deployment.
4. Both Custom Entity Store indexes (`leaseExpiresAt` and `by-schema-status-completed-at`) observed ACTIVE.
5. Hosted Custom Entity Store persistence and transaction/concurrency verification.
6. Live two-manager Jira acceptance, including visibility/redaction and same-key partial-write recovery.
7. Actual scheduled retention execution and persisted 90-day tombstone verification.
8. Explicit project/data-owner approval for the 90-day detailed-record retention policy.
9. Independently tested judge installation link.
10. Public YouTube demo shorter than five minutes and completed Devpost submission.
11. Manual Jira global-page launch verification.

Automated fixture, unit, adapter and resolver-harness results are supporting software evidence. They do not replace the actual app running in Jira, a live approval/write flow or the demo footage required by the contest.

## Official judging source

[Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules)
