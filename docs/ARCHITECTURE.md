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

The reviewed frontend source uses Forge UI Kit components and the Forge bridge. The resolver source uses Forge Resolver. Draft PR #34 at `9f61602b613515690944205d5fd533ebf602071d` contains the reviewed Forge manifest and `originatingAccountId` schema field. Account 5's source-level manifest/schema review is PASS. The manifest is not yet integrated into the combined release candidate, and authenticated Forge CLI validation and live deployment remain unverified.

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

The approval implementation is on open PR #21 and is not yet part of the accepted main baseline. It preserves a global SHA-256 reservation key derived from Jira site, target project and cluster, independent of manager and analysis ID. Reservations use a five-minute logical lease, conditional claims, reservation-token-guarded writes, and separate creation, assignment and link recovery states.

The frozen backend head is d5d529c7e231ae370d8d61675a953f3f9722a747. Its application and shared-contract workflows passed 115/115 and 9/9. Account 5's independent resolver/security review is PASS, not final release sign-off.

The no-issue-key privacy path uses immutable originatingAccountId. During a held create, only the originating manager may receive the saved pending/conflict intent. A different manager gets one minimal redacted created[] acknowledgement, with no same-cluster pending, failure or conflict details. If an issue key exists, the resolver checks visibility in the requesting manager's current Jira context. Only a plain object containing exactly visible: true authorizes saved issue details. Denied, thrown, malformed, non-plain or extended results fail closed. Tests cover completed replay, pending/conflict denial, claim-loser denial, expired-reservation denial, immutable origin ownership and tombstone duplicate prevention.

PR #28 head bc42fed71d628bdef9f5f7a191576f63b9219352 implements and exports the matching read-only checkEngineeringIssueVisibility({ issueKey }) adapter method using api.asUser().requestJira(). Its 138/138 application and 9/9 contract tests pass. Account 5's independent review is PASS, including direct visibility tests, duplicate-page/conflict handling, active-work field minimization, asymmetric Blocks direction/idempotency and the real adapter-to-resolver 403 denial regression. The branch is rebased directly on the frozen PR #21 backend.

The backend implements 90-day detailed-record retention after completion and conditional compaction into a schema-version-3 tombstone containing only schema version, record type, operation hash, terminal status and completion timestamp. Cursor and tombstone unit tests pass. Project/data-owner approval and live Custom Entity Store transactions, index behavior and scheduled retention execution remain unverified.

## Test data path

Synthetic fixtures are source records, not precomputed analysis results. Fixture ground truth remains separate from application inputs. The same normalization, clustering, matching and recommendation functions are used for fixture and normalized Jira inputs.

Fixture tests validate the synthetic data and its ground-truth separation. Unit tests validate module behavior using controlled inputs and stubbed Jira responses. Neither type proves that the app is deployed or that live Jira permissions and Forge storage transactions work on a real site. The fixture files are not an automatic Jira import.

## Forge and Jira platform requirements

The current Forge platform candidate is open draft PR #34 at 9f61602b613515690944205d5fd533ebf602071d. Its branch contains the root manifest.yml, package.json, package lockfile, Jira global-page wiring, resolver and daily retention trigger while preserving the registered App ID and existing scopes. Account 5's manifest/schema review is PASS. These files are not yet integrated into the combined release candidate.

The reviewed manifest includes originatingAccountId: string, leaseExpiresAt and the by-schema-status-completed-at retention index. The validator requires the attribute and checks the registered App ID, module/resolver wiring, scopes, daily trigger, retention export and timeout. Exact platform run 50796467950 passed structural validation and 115/115 tests. Authenticated Forge CLI lint was skipped because protected credentials were unavailable; live Custom Entity Store behavior and deployment remain unverified.

Platform run 50791364306 passed locked npm ci, structural validation and 108 application tests. Authenticated Forge CLI lint was explicitly skipped because the Forge credentials were not configured. No authenticated lint, deployment, index activation, installation or manual app launch has been verified.

The reviewed source uses:

- Forge UI Kit and the Forge bridge in the Jira page frontend.
- Forge Resolver functions for project options, metadata, dashboard analysis and approval.
- Jira REST requests through api.asUser().requestJira(), preserving the current user's Jira permissions.
- Forge KVS for short-lived analysis snapshots.
- Forge Custom Entity Store access for approval reservation records.

The adapter uses Jira project search, enhanced JQL issue search with pagination, bulk changelog retrieval, assignable-user lookup, project-scoped issue-type metadata, issue-link-type metadata, issue creation, assignment and issue-link APIs.

The current code bounds project selection, issue retrieval and link operations. The Jira adapter request-count audit is a source-level request-count analysis, not a live latency benchmark. Measure dashboard and approval timings on the installed app before making a performance guarantee.

## Known limitations

- Text similarity can produce false positives and false negatives.
- A Jira issue link proves a recorded relationship, not resolution.
- Assignment history is evidence of previous involvement, not expertise.
- Assigned-work counts are recorded workload indicators, not capacity or availability.
- Results are limited to issues visible to the current user in selected projects and periods.
- The manager approves one cluster per invocation.
- Reservation and marker recovery reduce duplicate risk but cannot guarantee exactly-once Jira writes.
- The no-issue-key cross-manager privacy correction and existing-issue visibility authorization pass backend resolver tests and Account 5 review on PR #21. The real adapter-to-resolver 403 visibility-denial regression is now present and reviewed PASS on rebased PR #28 head `bc42fed71d628bdef9f5f7a191576f63b9219352`.
- Adapter duplicate-page handling, active-work field minimization and asymmetric directional-link tests pass Account 5 review on PR #28. The branch still requires rebase and the real visibility integration regression.
- The 90-day retention and tombstone logic pass backend unit tests, but project/data-owner approval and live Forge Custom Entity Store behavior remain outstanding.
- PR #34's manifest is a reviewed draft candidate, not accepted main or a deployed configuration. Its source-level schema checks pass, but runtime persistence and index activation are unverified.
- No integrated-release workflow has been run on the exact current combined candidate. The project remains FAIL / NOT READY.
