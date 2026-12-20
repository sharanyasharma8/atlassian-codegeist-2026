# Analysis engine

The analysis engine is a pure JavaScript module. It accepts normalized issue records and does not call Jira APIs, import Forge packages or depend on the frontend.

Run the unit tests from the repository root with:

\`\`\`sh
node --test src/engine/analysis.test.mjs
\`\`\`

## Normalized input contract

Issue records use the following fields:

| Field | Type | Meaning |
|---|---|---|
| id | string | Jira issue ID. Accepted but not used in analysis. |
| key | string | Jira issue key |
| projectKey | string | Jira project key. Project selection is handled by the adapter. |
| summary | string | Issue summary |
| description | string | Plain text description, not ADF |
| priority | string or null | Jira priority name |
| labels | optional string array | Jira labels, used as an additional guard when supplied. The analysis works without labels. |
| statusCategoryKey | string or null | Jira status category key |
| resolution | string or null | Resolution name when resolved |
| issueLinks | array | Recorded links as \`{ issueKey, linkType }\` |
| assigneeAccountId | string or null | Current assignee for active-work counting |
| dueDate | YYYY-MM-DD or null | Due date for overdue counting |
| assignmentHistory | array | Historical assignments as \`{ accountId, assignedAt }\` |
| assignedAccountIds | string array | Alternative pre-aggregated historical assignee IDs |

The Jira adapter is responsible for converting descriptions to plain text, extracting issue links, mapping status categories and supplying assignment history. It must also enforce the approved customer, engineering-candidate and historical-assignment time windows before calling the engine. Historical issue records should include all relevant prior assignees in `assignmentHistory`, not only the current assignee. The engine does not interpret Jira REST or Atlassian Document Format payloads.

Developer records contain \`accountId\` and \`displayName\`.

The workload calculation requires an explicit \`asOf\` date in YYYY-MM-DD format. An issue is counted as open when it has no resolution and is not in the Done status category. An open issue is overdue when its due date is earlier than the supplied as-of date.

## Exports

- \`normalizeText\` and \`tokenize\` prepare issue text.
- \`cosineSimilarity\` compares sparse normalized vectors.
- \`clusterCustomerIssues\` creates deterministic customer problem clusters.
- \`matchEngineeringCoverage\` adds confirmed, possible, uncovered or insufficient-evidence coverage states.
- \`buildDeveloperSummaries\` returns related resolved issue evidence and raw assigned-work indicators.
- \`recommendDevelopers\` allocates uncovered recurring clusters using historical evidence first and workload only as a tie-breaker.
- \`analyzeEngineeringFlow\` runs the complete analysis.

## Decision rules

Text vectors use term frequency and smoothed inverse document frequency with L2 normalization. The summary is weighted twice by including it twice in the analysis text.

Customer clustering uses deterministic complete-linkage merging. Every cross-cluster issue pair must clear the similarity threshold and share enough informative terms. Where both issues have labels, at least two labels must overlap, unless the text similarity is at least 0.25 and one label overlaps. This reduces broad-topic merges such as billing documents and billing webhooks.

Sentences that explicitly state that an issue is separate from or unrelated to another issue are excluded from the text representation. This is a narrow safeguard, not a general natural-language understanding feature.

Possible engineering matches require a recurring customer cluster, sufficient similarity for every customer issue in the cluster, shared informative terms and compatible labels when labels are available. A single customer report receives an insufficient-evidence state rather than a speculative possible match.

A recorded Jira link is always kept separate from a text-similarity suggestion. It confirms a recorded relationship, not resolution of the customer problem.

Historical evidence uses resolved issues and recorded historical assignees. It does not turn assignment history into a skill score. Workload counts are raw assigned-work indicators, not availability or capacity.

The default thresholds are conservative starting values:

- Customer clustering cosine similarity: 0.055.
- Possible engineering coverage cosine similarity: 0.18.
- Historical evidence cosine similarity: 0.09.
- Minimum shared informative terms: 2.

Thresholds and explanation limits are validated when supplied. These values have been checked against the included synthetic labelled fixtures, not calibrated as general-purpose accuracy thresholds. The fixtures are synthetic and do not establish production precision or recall.

## Known limitations

TF-IDF is lexical. It can miss semantically similar issues that use different terminology and can find textually similar issues that describe different causes. Labels provide an additional guardrail when present, but labels may be inconsistent or missing.

The engine follows the proposed shared interface in `work/account-1-architecture-contract`. It remains on its own workstream branch until the architecture and integration owner accepts the contract and coordinates branch integration.
