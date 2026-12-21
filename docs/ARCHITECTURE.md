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

The approval implementation is present in the open PR #21 branch and the Jira adapter hardening is in stacked PR #28. These changes are not yet integrated into the accepted main baseline.

The frontend calls `approveRecommendations` only after explicit manager confirmation. The resolver validates the analysis snapshot, user and Jira site, target project, cluster eligibility, issue type, link type and assignable owner before writing.

The analysis snapshot is scoped to the current Jira account and site and expires after 30 minutes. Approval operations are reserved by Jira site, target project and cluster ID. The operation key is a SHA-256 digest of that tuple. The manager identity and analysis ID are not part of the key, so managers contend for the same reservation when they approve the same cluster in the same site and target project.

The resolver stores approval records in the Forge Custom Entity Store entity `efo-approval`. The initial reservation uses `FAIL_IF_EXISTS`. Active reservations use a five-minute logical lease. An expired, incomplete reservation can be reclaimed with a conditional transaction. Progress updates are conditional on the reservation token, preventing an older invocation from overwriting a newer reservation.

**Open P2 retention finding:** completed approval records currently retain full intent, account identifiers, issue key/URL and assignment/link details indefinitely. A product/data owner must approve the detailed-field retention period. The intended minimization design is to compact completed operations to a durable tombstone that preserves site/project/cluster identity and terminal state for duplicate prevention. A short TTL on the whole approval record would weaken that guarantee.

The shared contract and frontend limit approval to one cluster per invocation. A manager can submit a different cluster in another invocation using the same unexpired analysis snapshot. A repeated completed cluster returns its saved result.

**Open P1 security finding:** the current completed-record replay path does not re-authorize visibility of the saved target issue in the requesting manager's Jira context before returning the issue key, browse URL and assignment/link details. Account 5 identified this as a potential issue-level-security disclosure when a second manager can see the source cluster but cannot browse the created issue. Do not release until the resolver performs a current-user target-issue read, returns a redacted already-processed response on 403, and passes the cross-manager regression. The live Jira issue-security acceptance test is also required.

The created Jira issue key is persisted immediately after creation and before assignment or linking begins. Creation, assignment and per-customer-link outcomes are stored separately. A retry resumes the saved manager-approved intent, skips completed stages and retries only unfinished work.

Each pending result exposes the persisted creation state: `status`, `outcomeUnknown`, `reconciliationRequired`, `code` and `message`. A create retry is offered only for a known failed outcome when both outcome flags are explicitly false. Ambiguous create outcomes and duplicate idempotency-marker matches require manual reconciliation, not an ordinary retry.

The Jira issue label is a best-effort marker for recovering an uncertain create response. Marker search and issue creation are separate Jira requests, not one atomic Jira transaction.

**Open P2 adapter findings:** search pagination must deduplicate repeated issue keys (or fail closed on conflicting records); active-work searches should omit descriptions unused by workload counts; and link retry preflight must compare both endpoints and inward/outward direction rather than treating a reverse directional relationship as already linked. These cases require adapter regressions before integration. Jira search indexing can be delayed, and a network failure can leave the outcome ambiguous. The reservation flow is not an exactly-once guarantee. If multiple Jira issues carry the same marker, automated creation stops and an operator must inspect and reconcile the duplicates manually.

The unit tests use a controlled storage harness and Jira request stubs. They do not prove deployed Forge Custom Entity Store transaction behavior. A live test site is still required.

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
- Similar issue descriptions do not establish a common root cause.
- Jira links establish a recorded relationship, not resolution.
- Assignment history does not establish expertise.
- Assigned issue counts do not establish capacity or availability.
- Restricted issues may be absent from search results.
- Results apply only to selected projects, accessible issues and the selected analysis period.
- A no-match result does not prove that no related work exists outside the selected scope.
- The MVP approves one cluster per invocation.
- Approval reservations and marker recovery reduce duplicate risk but cannot guarantee exactly-once Jira writes.
- Live Forge storage, deployment, installation and Jira acceptance remain unverified.
