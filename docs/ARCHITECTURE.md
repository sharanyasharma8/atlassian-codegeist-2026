# Architecture and data interpretation

## Product workflow

Engineering Flow Orchestrator is a manager-facing Jira application. It connects customer-facing issues with engineering work and helps a manager allocate uncovered problem clusters.

The workflow is:

1. Retrieve customer-facing issues from a selected project and analysis period.
2. Retrieve engineering issues from a selected project and analysis period.
3. Normalize issue summaries and descriptions.
4. Group similar customer issues into explainable clusters.
5. Inspect actual Jira issue relationships.
6. Compare clusters with engineering issue text to find possible matches.
7. Retrieve relevant historical assignment evidence and current assigned-work indicators.
8. Recommend one primary developer for each uncovered cluster.
9. Let the manager edit the owner.
10. Create one engineering issue per approved cluster, assign it, link the supporting customer issues and add an execution pack.

The shared implementation contract is documented in [the implementation contract](https://github.com/sharanyasharma8/atlassian-codegeist-2026/blob/main/docs/IMPLEMENTATION_CONTRACT.md). It is the source of truth for resolver names, request shapes and normalized data. The architecture uses a Jira global page, UI Kit with native rendering and one Forge resolver module.

## Evidence types

The application must keep these evidence types separate.

### Customer issue cluster

A group of customer-facing issues that the analysis considers similar. Each cluster should include its issue keys, a representative summary and a short explanation based on shared terms or other visible evidence.

### Confirmed engineering relationship

A relationship recorded in Jira. It proves that the issues are linked. It does not prove that the customer problem has been resolved.

The application should inspect the link type and project of the linked issue. It should not treat every issue link as an engineering relationship.

### Possible engineering match

A text-based candidate found by comparing a customer cluster with engineering issues. It is not a Jira relationship. The UI must label it as a suggestion and show the candidate issue key and reason.

### No matching engineering work found

This means no qualifying candidate was found in the selected engineering project and analysis window. It does not establish that no work exists elsewhere in the organization.

## Analysis engine

The current analysis engine is a pure JavaScript module at `src/engine/index.mjs`. Its public functions are:

- `normalizeText` and `tokenize`
- `cosineSimilarity`
- `clusterCustomerIssues`
- `matchEngineeringCoverage`
- `buildDeveloperSummaries`
- `recommendDevelopers`
- `analyzeEngineeringFlow`

The normalized input contract is documented in [src/engine/README.md](../src/engine/README.md). The Jira adapter must convert Jira REST records and Atlassian Document Format descriptions into that contract.

## Text analysis

The baseline uses text normalization, TF-IDF and cosine similarity. It does not require an external model provider.

The pipeline should:

- Extract text from Jira summaries and Atlassian Document Format descriptions.
- Normalize whitespace and case.
- Tokenize consistently.
- Remove common stop words.
- Build vectors over the bounded input set.
- Compare support issues and engineering candidates.
- Group support issues using a representative or centroid comparison.
- Keep singleton and ambiguous records visible as controls during evaluation.

A similarity score is a text-similarity measure. It is not a probability that two issues have the same root cause.

The current engine uses deterministic complete-linkage merging, informative shared terms and label overlap as guardrails. Its starting thresholds are documented in [src/engine/README.md](../src/engine/README.md). The labelled fixtures are used by `src/engine/analysis.test.mjs` to check the expected cluster and coverage states.

The final similarity threshold must be evaluated against labelled examples. Thresholds should not be selected only to make the demo look clean.

## Developer assignment evidence

Historical assignment evidence should be reconstructed from changelog items where the changed field is `assignee`.

A changelog author is not automatically a developer who worked on the issue. Status, priority, comment or description changes must not be counted as assignment history unless the approved specification defines a separate evidence type.

The application should retain:

- Developer account ID.
- Engineering issue key.
- Previous and new assignee values.
- Assignment timestamp.
- Relevant component, label or cluster context.

The recommendation explanation should refer to recorded assignment evidence. Assignment history is evidence of previous involvement, not proof of expertise.

## Current assigned-work indicators

Workload information should be calculated from issues currently assigned to a developer in the selected engineering project.

At minimum, report:

- Number of unresolved assigned issues.
- Number of overdue unresolved assigned issues.
- The project and analysis date used for the count.

Do not label these values as capacity, availability or remaining bandwidth.

## Allocation

For every uncovered problem cluster, recommend one primary developer.

The current analysis engine ranks candidates using the available historical evidence and similarity, then uses raw assigned-work indicators as tie-breakers. The adapter must provide the assignment history defined by the shared contract. Do not add a recency score unless it is implemented and tested in the engine.

The recommendation should consider:

- Relevant historical assignments and similarity to the cluster.
- Current unresolved assigned-work count.
- Current overdue assigned-work count.
- Other cluster recommendations already made in the same allocation run.
- Whether the developer can be assigned in the target project.

The manager must be able to edit the proposed owner before approval.

Do not create separate investigation, review or testing tasks automatically. One independent problem cluster produces at most one new engineering issue.

## Write workflow

No Jira write should occur during analysis or recommendation.

The frontend must call the `approveRecommendations` resolver only after explicit manager confirmation. The resolver must validate the stored analysis snapshot, current account and site, selected target project, cluster eligibility, issue type, link type and assignable owner before any Jira write.

For each approved cluster, the application must:

1. Create exactly one engineering issue.
2. Assign the selected developer.
3. Add the structured execution pack as Atlassian Document Format.
4. Link the relevant customer issues.
5. Report create, assignment and per-issue link results separately.

Issue creation, assignment and linking are separate operations. The UI must report partial success accurately and must not create another issue when the manager retries a failed link operation.

Use the stable cluster ID as part of the idempotency marker and retain a short-lived approval record in Forge KVS. Before retrying an uncertain create, look up the marker and reuse the created issue. A retry must not create a second issue for the same approved cluster.

## Approval reservation and write recovery

Each approval uses a global SHA-256 reservation key derived from the Jira site, target project and cluster ID, independent of the initiating manager and analysis ID. Reservations use a five-minute logical lease, conditional claims and reservation-token-guarded progress updates. The MVP accepts at most one approved cluster per resolver invocation; additional clusters require separate approval requests.

The initial reservation stores immutable `originatingAccountId`. Before an engineering issue key exists, only the originating manager may receive the saved pending/conflict intent; other managers receive the minimal redacted acknowledgement. Once an issue key exists, saved issue-specific details are returned only after the requesting manager's current-user Jira visibility check returns exactly `{ visible: true }`. Denied, malformed, thrown or extended visibility results fail closed.

The resolver persists the created engineering issue key before assignment and customer linking. Creation, assignment and linking have separate outcomes. Recovery resumes the original approved intent against that same issue key, retries only unfinished stages and checks existing links before creating missing ones. An ambiguous create outcome or duplicate idempotency marker requires reconciliation rather than another automatic create.

The backend implements 90-day detailed-record retention followed by a conditional version-3 tombstone containing only schema version, record type, operation hash, terminal status and completion timestamp. Unit tests cover pagination, repeated-cursor rejection and duplicate prevention. Project/data-owner approval for the 90-day policy and live hosted storage/retention behavior remain unverified.

## Test data path

Synthetic fixtures are source records, not precomputed analysis results. The current engine fixture integration tests are in `src/engine/analysis.test.mjs`, and fixture integrity tests are in `tests/fixtures.test.mjs`.

The fixture loader should feed the same normalization, clustering, matching and recommendation functions used for Jira data. Only the data source should change.

The fixture ground truth must remain outside the analysis input.

The analysis engine is tested in `src/engine/analysis.test.mjs`. The resolver contract and shared request validation are integrated on main. Resolver, Jira adapter, frontend and write-path tests remain dependent on their implementation.

## Platform considerations

Use the `jira:globalPage` Forge module with UI Kit native rendering and one resolver module. The frontend must call the resolver through `invoke`, not call Jira REST directly.

Use Jira REST APIs in the current user's permission context through `api.asUser().requestJira()`. The adapter should use `POST /rest/api/3/search/jql` with `nextPageToken` and `POST /rest/api/3/changelog/bulkfetch` filtered to assignee changes. Do not use the older `/rest/api/3/search` endpoint.

The shared contract specifies `nodejs26.x`, classic scopes `read:jira-work`, `write:jira-work` and `read:jira-user`, plus `storage:app` when Forge KVS is used. Confirm the final manifest against the actual API calls. Use KVS only for minimal analysis snapshots, expiry and idempotency records. Do not persist full issue descriptions.

User-initiated Forge invocations have a 25-second runtime limit. Keep searches bounded, request only required fields, use bulk changelog retrieval and return explicit truncation or permission warnings. Never present incomplete retrieval as a complete no-match result.

Issue creation and linking require appropriate project permissions. Issue linking must be enabled on the Jira site.

## Known limitations

- Text similarity can produce false positives and false negatives.
- Similar issue descriptions do not establish a common root cause.
- Jira links establish a recorded relationship, not resolution.
- Assignment history does not establish expertise.
- Assigned issue counts do not establish capacity or availability.
- Restricted issues may be absent from search results.
- Results apply only to the selected projects, accessible issues and analysis period.
