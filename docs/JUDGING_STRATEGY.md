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

## Current candidate and release evidence

### PR #28 adapter: merged

PR #28 is merged into `main` at merge commit `1010aa95d7beadd2e29c0cc17c52dfc21bdeb7c7`, from reviewed adapter head `265e53e97afd612f7c3d3b96099cb5658dddb5e0`. Its exact-head and post-merge application checks passed 139/139. Account 5's adapter source-review PASS applies to that merged source.

### PR #49 integrated candidate: Account 5 source-review PASS

PR #49 is a disposable candidate at exact head `8505ef63c8849644f3176f8aabba78e9054fada6`. Account 5 recorded **PASS — independent source review** on this exact SHA in [PR #49 comment 6441613733](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/49#issuecomment-6441613733). The review covered the pinned adapter, platform, frontend, resolver, storage and shared-contract source, as well as the integrated recovery path.

This is a candidate-specific source/integration review PASS. The review explicitly does **not** provide final main-branch, deployment or release approval. The candidate's application workflow [50808355862](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808355862) and Forge platform workflow [50808356127](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808356127) completed successfully. The application run was a normal PR event, not PR #32's manual strict integrated-release dispatch. The platform run skipped authenticated Forge CLI lint because protected credentials were unavailable.

Do not extend this PASS to another candidate SHA or treat it as final release authorization. PR #49 remains a disposable draft.

### PR #34 Forge platform: merged after exact-head PASS

PR #34 merged to `main` at `c2ca230100d20c3764d8c9af7702e07b717b85c5` from exact source head `8c44ef2393f782d7ff38a704a6a437939435bea7`. The PR contained exactly nine platform-owned files. Exact-head Forge platform runs [50817848598](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50817848598) and [50817858950](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50817858950) each passed 140/140, 0 failed, 0 skipped, and structural manifest validation passed.

Account 5 recorded an independent exact-head PASS in [comment 6442439627](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/34#issuecomment-6442439627). The review covered the original App ID, Node 26 runtime, `originatingAccountId`, both indexes, retention trigger, scopes, workflow coverage and deployment safeguards. Authenticated Forge CLI lint was skipped in both latest platform runs because protected Forge credentials are not configured. No deployment, index activation or live Jira acceptance is evidenced.

### PR #32 documentation and release workflow: clean rebuild and exact-head CI required

PR #32's original branch `release/account-6-judge-readiness` accumulated more than 280 unrelated commits. It was rebuilt as a single commit `a836ed0c348e1c8c6a110a10fe1fdba9b3e3d316`, direct child of main `c2ca230100d20c3764d8c9af7702e07b717b85c5`, preserving only the 13 intended paths. Exact-head normal Application run [50828276016](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50828276016) passed 139/139 across five available suites; JSX/ESLint await PR #23.

The clean 13-file rebuild and exact-head normal CI are complete. PR #32 is ready for merge on the recorded normal check; strict manual integrated-release validation remains a later gate after PR #23.

### Earlier candidate verdicts remain scoped to their SHAs

Account 5's earlier integrated source/security PASS on PR #44 applies only to disposable candidate `151fe39cf6aba01414ee8dcd4dcddbfbf5c78124` and its pinned inputs. It is not a substitute for the later PR #49 review or final live release acceptance. Account 5 separately recorded the exact-head #34 PASS in comment 6442439627.

PR #46 and PR #47 recorded an older adapter test-fixture mismatch (`Blocks` requested while the resolver metadata stub advertised `Relates`). Those results apply only to those candidate snapshots. Historical PR #36 candidate `407aab5e85d92404c98f6201872aa07f8748e541` retains Account 5's **FAIL — release not approved** verdict for that SHA only.

### Remaining release gates

The project remains **BLOCKED / NOT READY** despite the PR #49 candidate-specific source-review PASS. Before calling it ready for judging:

1. Merge PR #32 after its successful exact-head normal CI; then coordinate Account 4 to rebase PR #23 last.
2. Run the final consolidated validation after PR #23 is merged, including the manual strict integrated-release dispatch.
3. Run PR #32's manual `workflow_dispatch` with `validation_mode=integrated-release` against the exact integrated candidate and record all required suites and skips.
4. Configure protected Forge credentials and pass authenticated Forge CLI lint. Structural manifest validation is not authenticated CLI lint.
5. Obtain explicit owner authorization for any non-production deployment, then verify both Custom Entity Store indexes, real persistence/transactions, scheduled retention and two-manager behavior on the test site.
6. Obtain explicit project/data-owner approval for the 90-day detailed-record retention policy. No such approval is recorded.
7. Complete live Jira read, approval, create, assignment, link and same-key partial-write recovery acceptance; manual app launch; independent installation and external sharing; judge installation link; and public demo.

Neither the PR #49 source-review PASS nor green CI establishes deployment, live Jira acceptance or retention-policy approval.

## Official judging source

[Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules)
