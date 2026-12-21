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

## Release evidence still required

The current branch-level evidence is positive but is not an integrated release result:

- PR #21 backend head d5d529c7e231ae370d8d61675a953f3f9722a747 passed 115/115 application and 9/9 contract tests. Account 5's independent resolver/security review is PASS. The no-key reservation privacy issue is corrected through immutable originatingAccountId; current-user visibility failures for saved Jira issues redact; claim-loser and expired-reservation denial tests pass. This is not final release sign-off.
- PR #28 adapter head bc42fed71d628bdef9f5f7a191576f63b9219352 passed 138/138 application and 9/9 contract tests. Account 5 marked the direct visibility API tests and duplicate-page, active-work fields and asymmetric Blocks direction regressions PASS. The real adapter-to-resolver visibility-denial regression is present and passed on the rebased adapter head, and PR #28 has not been rebased onto the final backend.
- PR #23 frontend head 596f95f0e8dcab1f005152127724096b97d09bad passed 111/111 application and 9/9 contract tests. JSX, ESLint and all three frontend regression suites passed. Account 4 confirmed the final redacted no-key contract and Account 5's frontend privacy review is PASS. PR #23 remains draft.
- PR #34 platform head 9f61602b613515690944205d5fd533ebf602071d passed structural manifest validation and 115 application tests. Authenticated Forge CLI lint was skipped. Its manifest and structural validator now declare `originatingAccountId: string` and remains based on an older backend.
- PR #32 documentation revision d98b1c270fcadd4d27387737dd90a3c0058524b5 passed 74/74 in [run 50798713578](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50798713578). Its JSX bundle passed, but the strict preflight was skipped on the pull-request event and frontend lint/suites were absent; only contracts, engine, fixtures, resolver and adapter suites ran. Later PR #32 changes are documentation-only.

The strict workflow_dispatch mode validation_mode=integrated-release has not been run on a valid combined candidate. The later audit branch 237a91c61310f4bbdf8e9f1b710c43d403878348 is not a valid candidate: its resolver/adapter source differs from the current branches, it has no manifest and its application run 50771644283 failed.

The historical Account 5 verdict FAIL applies to temporary candidate 407aab5e85d92404c98f6201872aa07f8748e541 only. That older candidate passed 150/150 tests in run 50778520876 but used older component snapshots. Preserve the verdict; do not apply it as a review of the latest independent branch heads.

PR #28 must be rebased and pass the real adapter-to-resolver test. PR #34 must be rebased and add the missing entity attribute. Then integrate the backend, adapter, frontend and platform files into one candidate and run the strict workflow on that exact SHA. Account 5 must review that combined candidate.

The 90-day detailed-field retention and tombstone policy still need project/data-owner approval and live Custom Entity Store/scheduled-trigger verification. Authenticated Forge CLI lint, deployment, external sharing, independent Jira installation, live Jira acceptance, a verified judge installation link and a public demo have not been verified. The project remains FAIL / NOT READY.

## Official judging source

[Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules)
