# Architecture and data interpretation

## Product workflow

Engineering Flow Orchestrator connects customer-facing Jira issues with engineering work and helps a manager allocate uncovered problem clusters.

1. Retrieve customer-facing and engineering issues from selected projects and analysis periods.
2. Normalize summaries and descriptions.
3. Group similar customer issues into explainable clusters.
4. Inspect recorded Jira issue relationships.
5. Compare clusters with engineering issue text to identify possible matches.
6. Retrieve historical assignee changes and current assigned-work indicators.
7. Recommend one primary owner for each eligible uncovered cluster.
8. Let the manager edit the owner and review the issue preview.
9. Create, assign and link one engineering issue for each approved cluster.

The shared resolver contract is documented in [the implementation contract](IMPLEMENTATION_CONTRACT.md). The architecture uses a Jira global page, Forge UI Kit native rendering and one resolver module.

## Evidence types

### Customer issue cluster

A group of customer-facing issues that the analysis considers similar. Each cluster should include issue keys, a representative summary and a short explanation based on visible evidence.

### Confirmed engineering relationship

A relationship recorded in Jira. It proves that the issues are linked. It does not prove that the customer problem has been resolved. The application checks the link type and linked issue project before treating a link as an engineering relationship.

### Possible engineering match

A text-based candidate found by comparing a customer cluster with engineering issues. It is not a Jira relationship. The UI labels it as a suggestion and shows the candidate issue key and matching evidence.

### No matching engineering work found

No qualifying candidate was found in the selected engineering project and analysis period. This does not establish that no work exists elsewhere in the organization.

## Analysis and developer evidence

The analysis engine is a pure JavaScript module at src/engine/index.mjs. It normalizes text, extracts content from Jira descriptions, clusters customer issues, compares engineering candidates and builds developer summaries.

Historical assignment evidence is reconstructed from changelog items whose changed field is assignee. A changelog author is not automatically a developer who worked on the issue. Status, priority, comment and description changes are not assignment history.

The recommendation explanation retains developer account IDs, engineering issue keys and assignment timestamps. Assignment history is evidence of previous involvement, not proof of expertise.

Current assigned-work indicators are calculated from issues currently assigned in the selected engineering project. Report unresolved assigned issues and overdue unresolved assigned issues with their project and as-of date. Do not label these values as capacity, availability or remaining bandwidth.

The recommendation may consider relevant assignment history, similarity, assignability and the raw assigned-work counts. The manager can change the proposed owner before approval. One independent problem cluster produces at most one new engineering issue.

## Approval reservation and write recovery

The approval recovery design is described here and in [Approval reservation storage](APPROVAL_STORAGE.md). Its resolver changes are still under review relative to the accepted main baseline. Treat these behaviors as integrated only after the corresponding source changes merge and the combined workflow passes.

No Jira write occurs during analysis or preview. The frontend calls approveRecommendations only after explicit manager confirmation. The resolver validates the stored analysis snapshot, account and Jira site, target project, cluster eligibility, issue type, link type and assignable owner before writing.

Approval operations are reserved by Jira site, target project and cluster ID. The operation key is a SHA-256 digest of that tuple, so two managers approving the same cluster in the same site and target project contend for the same reservation. The initiating manager and analysis ID are not part of the key.

The resolver stores these approval records in the Forge Custom Entity Store entity `efo-approval`. The initial reservation uses `FAIL_IF_EXISTS`. Active reservations have a five-minute logical lease. An expired, incomplete reservation can be reclaimed with a conditional transaction. Progress updates also use conditional transactions tied to the reservation token, preventing an older invocation from overwriting a newer reservation.

The created Jira issue key is persisted immediately after creation and before assignment or linking begins. Creation, assignment and per-issue link outcomes are stored separately. A retry resumes the saved manager-approved intent, skips completed stages and retries only unfinished work. The Jira adapter checks existing links before creating missing links. Completed records allow repeated approvals to return the saved result.

The Jira issue label is a best-effort marker for recovering an uncertain create response. Marker search and issue creation are separate Jira requests, not one atomic operation. Search indexing can be delayed and a network failure can leave the outcome ambiguous. The reservation flow is not an exactly-once guarantee. If multiple Jira issues carry the same marker, automated creation stops and an operator must inspect and reconcile the duplicates manually.

The unit tests for this flow use a controlled storage harness and stubbed Jira operations. They do not prove the deployed Forge Custom Entity Store transaction behavior. A live test site is still required. The current resolver also limits each approval invocation to one cluster until live Forge timing is measured. Account 2's request-count and control-flow findings are documented in [the Jira API performance audit](JIRA_API_PERFORMANCE_AUDIT.md) on its follow-up branch. See [Approval reservation storage](APPROVAL_STORAGE.md) for the entity schema, Forge scope and recovery details.

## Test data path

Synthetic fixtures are source records, not precomputed analysis results. Fixture ground truth remains separate from application inputs. The same normalization, clustering, matching and recommendation functions are used for fixture and normalized Jira inputs.

Fixture tests validate the synthetic data and its ground-truth separation. Unit tests validate module behavior using controlled inputs and stubbed Jira responses. Neither type proves that the app is deployed or that live Jira permissions and Forge storage transactions work on a real site.

## Forge and Jira platform requirements

The intended app uses a Jira global page and a Forge resolver function. The frontend calls the resolver through invoke; it does not call Jira REST directly.

Jira REST requests run in the current user's context through api.asUser().requestJira(). The adapter uses enhanced JQL search with pagination and bulk changelog retrieval filtered to assignee changes.

The deployment manifest must use runtime nodejs26.x and declare the Jira scopes required by the implementation: read:jira-work, write:jira-work and read:jira-user. The @forge/kvs package also requires storage:app. The efo-approval Custom Entity Store schema and leaseExpiresAt index must be declared under app.storage.entities. Preserve the app ID and dependencies from the generated Forge scaffold.

Forge user-initiated invocations have a 25-second runtime limit. Searches must be bounded, request only required fields and return explicit truncation or permission warnings. Incomplete retrieval must never be presented as a complete no-match result.

Issue creation, assignment and linking require the corresponding Jira permissions. Issue linking must be enabled on the site.

## Known limitations

- Text similarity can produce false positives and false negatives.
- Similar issue descriptions do not establish a common root cause.
- Jira links establish a recorded relationship, not resolution.
- Assignment history does not establish expertise.
- Assigned issue counts do not establish capacity or availability.
- Restricted issues may be absent from search results.
- Results apply only to the selected projects, accessible issues and analysis period.
- Approval reservation and marker recovery reduce duplicate risk but cannot guarantee exactly-once Jira writes.
