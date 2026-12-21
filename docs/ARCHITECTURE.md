# Architecture and data interpretation

## Product workflow

Engineering Flow Orchestrator connects customer-facing Jira issues with engineering work and helps a manager allocate uncovered problem clusters.

The current manager UI selects one customer-facing project, one engineering project and a lookback period. The shared request contract allows a maximum of four selected projects in the backend, but the current frontend exposes one customer project and one engineering project.

1. Retrieve accessible customer-facing and engineering issues for the selected period.
2. Normalize issue summaries and descriptions.
3. Group similar customer issues into explainable clusters.
4. Inspect recorded Jira issue relationships.
5. Compare clusters with engineering issue text to identify possible matches.
6. Retrieve historical assignee changes and current assigned-work indicators.
7. Recommend one primary owner for each eligible uncovered cluster.
8. Let the manager edit the owner and review the issue preview and execution pack.
9. Approve one cluster per invocation. Each approval creates at most one engineering issue, assigns the selected owner and links supporting customer issues.

The reviewed frontend source uses Forge UI Kit components and the Forge bridge. The resolver source uses Forge Resolver. The original generated Forge manifest is not in the repository, so the deployed Jira module declaration, runtime and resource wiring have not been independently verified.

## Evidence types

### Customer issue cluster

A group of customer-facing issues that the analysis considers similar. Each cluster includes issue keys, a representative summary and an explanation based on visible evidence.

### Confirmed engineering relationship

A relationship recorded in Jira. It proves that the issues are linked. It does not prove that the customer problem has been resolved. The application checks the link type and linked issue project before treating a link as an engineering relationship.

### Possible engineering match

A text-based candidate found by comparing a customer cluster with engineering issues. It is not a Jira relationship. The UI labels it as a suggestion and shows the candidate issue key and matching evidence.

### No matching engineering work found

No qualifying candidate was found in the selected engineering project and analysis period. This does not establish that no work exists elsewhere in the organisation or outside the selected period.

## Analysis and developer evidence

The analysis engine is a pure JavaScript module at `src/engine/index.mjs`. It normalizes issue text, extracts content from Jira descriptions, builds TF-IDF vectors, compares cosine similarity and clusters customer issues. It then compares each customer cluster with engineering candidates and builds developer summaries.

Historical assignment evidence is reconstructed from changelog items whose changed field is assignee. A changelog author is not automatically a developer who worked on the issue. Status, priority, comment and description changes are not assignment history.

The recommendation explanation retains developer account IDs, engineering issue keys and assignment timestamps. Assignment history is evidence of previous involvement, not proof of expertise.

Current assigned-work indicators are calculated from issues currently assigned in the selected engineering project. They count unresolved assigned issues and overdue unresolved assigned issues at the analysis time. They are not a measure of capacity, availability or remaining bandwidth.

The recommendation may consider relevant assignment history, similarity and assignability. The manager can change the proposed owner before approval. The execution pack distinguishes the original recommended developer and the historical issues supporting that recommendation from the manager-selected final owner. It records the selected owner's unresolved and overdue assigned-work counts at analysis time.

## Approval reservation and write recovery

The approval implementation is on open PR #21 and is not yet part of the accepted main baseline. It uses a site/project/cluster reservation key, a five-minute lease, conditional claims, reservation-token-guarded progress updates and separate creation, assignment and link recovery states.

PR #21 head e473f9093499dc9fbf11b01abafcbe17e32b090b adds current-user target-issue visibility checks before returning saved issue-specific details and fails closed with a minimal redacted acknowledgement. It also implements 90-day completed-record detail retention and durable tombstone compaction. The branch passes 109/109 application tests and 9/9 contract tests. Account 5 has not issued a fresh independent verdict. The real adapter method checkEngineeringIssueVisibility({ issueKey }) is missing from PR #28, so this visibility boundary is not verified end-to-end.

A new pre-creation reservation privacy scenario has been identified. A reservation without an issue key cannot be checked by the target-issue visibility adapter. Pending/conflict response helpers may still expose reservation state, creation details or saved intent. This is under investigation pending reproduction and correction by Account 2. Do not treat the backend security gate as cleared.

The 90-day detail period and durable tombstone lifetime require project/data-owner approval. The scheduled trigger still depends on integration of the original Forge manifest, and live Custom Entity Store transaction/compaction behavior has not been verified.

The latest PR #28 adapter source contains duplicate-key deduplication, active-work field minimization and endpoint-direction matching. Account 5 found required page-overlap/conflicting-record tests and active-work request-field assertions missing. Its reverse-link regression uses symmetric Relates, not an asymmetric type. Treat these as implementation present, QA coverage incomplete. PR #28 also lacks the visibility adapter method and remains based on an older backend head.

## Test data path

Synthetic fixtures are source records, not precomputed analysis results. Fixture ground truth remains separate from application inputs. The same normalization, clustering, matching and recommendation functions are used for fixture and normalized Jira inputs.

Fixture tests validate the synthetic data and its ground-truth separation. Unit tests validate module behavior using controlled inputs and stubbed Jira responses. Neither type proves that the app is deployed or that live Jira permissions and Forge storage transactions work on a real site. The fixture files are not an automatic Jira import.

## Forge and Jira platform requirements

The reviewed source uses:

- Forge UI Kit and the Forge bridge in the Jira page frontend.
- Forge Resolver functions for project options, metadata, dashboard analysis and approval.
- Jira REST requests through `api.asUser().requestJira()`, preserving the current user's Jira permissions.
- Forge KVS for short-lived analysis snapshots.
- Forge Custom Entity Store access for approval reservation records.

The original Forge manifest and package lock are not integrated into this repository. The target deployment configuration documented by the implementation includes a Jira global page, a resolver function, Node.js 26 runtime, Jira scopes `read:jira-work`, `read:jira-user` and `write:jira-work`, plus Forge scope `storage:app`. These declarations must be confirmed against the recovered generated manifest before deployment.

The adapter uses Jira project search, enhanced JQL issue search with pagination, bulk changelog retrieval, assignable-user lookup, project-scoped issue-type metadata, issue-link-type metadata, issue creation, assignment and issue-link APIs.

The current code bounds project selection, issue retrieval and link operations. The Jira adapter request-count audit is documented in PR #28. It is not a live latency benchmark. Measure dashboard and approval timings on the installed app before making a performance guarantee.

## Known limitations

- Text similarity can produce false positives and false negatives.
- A Jira issue link proves a recorded relationship, not resolution.
- Assignment history is evidence of previous involvement, not expertise.
- Assigned-work counts are recorded workload indicators, not capacity or availability.
- Results are limited to issues visible to the current user in selected projects and periods.
- The adapter source contains duplicate-key deduplication, active-work field minimization and endpoint-direction implementation, but required regression coverage is incomplete. Overlapping duplicate-page tests and an active-work fields assertion are missing. Reverse-direction coverage uses symmetric Relates rather than an asymmetric link type.
- The completed-replay resolver and 90-day retention code pass PR #21 branch tests, but Account 5 has not issued a fresh verdict. The real visibility adapter method and the new pre-creation reservation privacy correction are outstanding.
- Unit tests use a controlled storage harness and Jira request stubs. They do not prove deployed Forge Custom Entity Store behavior.

