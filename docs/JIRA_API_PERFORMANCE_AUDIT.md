# Jira API performance audit

## Scope and method

This is a request-count and control-flow audit of the Jira adapter and approval resolver. It is not a live latency benchmark: no installed Forge app, live Jira tenant trace, or production request timings were available. Counts below are derived from the adapter's loop bounds, page limits, resolver guardrails, and endpoint calls. They are not observed durations or proof that an invocation completes within its runtime limit. Source-response validation rejects missing/malformed issue-link snapshots and malformed changelog data, and normalizes Jira's Unix epoch-second changelog timestamps. These checks use responses already requested and do not add Jira API calls, so request-count bounds remain unchanged.

## Dashboard retrieval

Let:

- (C) be the selected customer-project count.
- (E) be the selected engineering-project count.
- (C \\geq 1), (E \\geq 1), and (C + E \\leq 4).

The adapter performs four JQL data-source passes:

| Pass | Per-project searches | Maximum pages per project |
|---|---:|---:|
| Customer candidates | (C) | 2 |
| Engineering candidates | (E) | 2 |
| Resolved engineering history | (E) | 2 |
| Active engineering work | (E) | 2 |

The maximum JQL page calls are therefore (2(C + 3E)). The largest permitted selection is (C=1, E=3), which gives **20 JQL page calls**. Other four-project splits are lower: (C=2,E=2) gives 16; (C=3,E=1) gives 12.

Historical issues are capped at 100 per engineering project. With at most three engineering projects, the changelog batch contains at most 300 issue IDs, below the 1,000-ID batch size. The bulk changelog stage can therefore use one batch and at most three `bulkfetch` pages. If no historical issues are returned, it makes no changelog call.

The target-project assignable-user search adds one call. The logical upper bound for a four-project dashboard request is:

| Stage | Maximum logical Jira calls |
|---|---:|
| Four JQL passes | 20 |
| Bulk assignee changelog | 3 |
| Assignable users | 1 |
| **Total** | **24** |

This excludes retries. Read requests may be attempted twice after one transient network failure or 5xx response; a 429 is retried only once when `Retry-After` is at most one second. In the theoretical case where all 24 logical calls qualify for a retry, the request count can reach 48, plus retry delay. This is a theoretical request count, not a prediction that every request will retry.

### Serial execution and latency risk

The adapter currently processes each project in `searchProjects` sequentially, awaits the four data-source passes sequentially, follows each pagination token sequentially, then retrieves changelogs and assignable users. The 24-call upper-bound path is therefore predominantly serial, not 24 parallel requests.

The 25-second Forge invocation limit is a hard platform boundary, not an observed duration for this path. Dividing 25 seconds by 24 calls gives about 1.04 seconds per logical call as a simple budget illustration only; it is not a measured average. Calls have unequal durations, and analysis CPU, Forge startup/serialization, KVS work, and retry delay also consume the invocation budget. The historical bulk changelog call and the JQL passes are plausible dashboard bottlenecks because they can return large datasets, and the changelog stage may span three sequential pages.

**Assessment:** the four-project dashboard path has a known request-count ceiling, but there is no live timing evidence to show that it reliably completes within 25 seconds. Its worst-case completion time cannot be guaranteed from request counts alone. No dashboard retrieval, pagination, or concurrency behavior was changed as part of this audit.

## Approval and Jira writes

The resolver now enforces `MAX_APPROVED_CLUSTERS_PER_INVOCATION = 1`. A request containing more than one approved cluster is rejected server-side before approval metadata lookup or approval Jira write calls. Therefore, the approval path is bounded to **zero or one approved cluster per invocation**; the earlier unbounded multi-cluster scenario no longer applies.

Before processing the one permitted cluster, the resolver validates the target project's creation metadata and assignable users. `getProjectCreationMetadata` runs issue-type lookup and link-type lookup concurrently; assignable-user lookup runs alongside that metadata work. This is **3 logical Jira calls normally**, or **4** if issue-type metadata requires its second page.

For one newly created cluster with 25 customer issues, the maximum-link approval request count is:

| Step | Calls | Notes |
|---|---:|---|
| Marker preflight search | 1 | Read-only JQL lookup |
| Create engineering issue | 1 | Only when no marker match exists |
| Assign issue | 1 | Separate write after issue-key persistence |
| Read existing issue links | 1 | Fail-closed idempotency preflight |
| Resolve link type | 1 | Repeated after the metadata preflight |
| Create customer links | Up to 25 | Sequential writes; bounded by `MAX_LINKED_CUSTOMER_ISSUES` |
| **One-cluster total** | **Up to 30** | Excludes recovery lookup and retries |

Adding the 3–4 metadata/user preflight calls gives **33–34 logical Jira calls** for one newly created maximum-link cluster. This logical count excludes additional physical attempts from the retry policy on eligible read-only requests; writes are not automatically retried. If the marker preflight reuses an existing issue, the create POST is skipped, reducing this scenario by one call. A later invocation that reconciles an uncertain create may add one read-only marker lookup; it must not issue another create merely because the marker is not found or the lookup is inconclusive.

The link writes are sequential because `linkCustomerIssues` awaits each POST in its loop. They are the most clearly bounded serial write segment in a maximum-link approval: up to 25 customer-link requests, in addition to the marker, create, assignment, link-preflight, and link-type calls. Assignment is also a separate sequential step so the resolver can persist the created issue key first.

**Assessment:** the one-cluster guardrail removes the unbounded cluster multiplier, but it does not establish that a maximum-link approval fits within 25 seconds. The 33–34 figure is a request-count estimate, not a measured latency result. No live Forge timing data is available, and sequential link writes may still consume substantial runtime on a slow Jira site or during rate limiting. The implementation must not be described as reliably fitting within the invocation limit based on this estimate.

## Recommendations

1. Measure per-endpoint p50/p95 latency and total resolver duration on the installed Forge app, separating the four dashboard JQL passes, bulk changelog pages, user lookup, approval metadata, marker lookup, create, assignment, link preflight, link-type lookup, and each customer-link write.
2. Retain the server-side one-cluster cap until measured latency and rate-limit behavior provide evidence for any change. Do not infer a higher safe cap from this request-count audit.
3. Keep the current adapter call flow focused. Revisit the repeated link-type lookup only with a traced measurement and a coordinated interface change; this PR does not add caching or redesign retrieval.
4. Consider bounded dashboard parallelism only if live measurements show the retrieval path is the bottleneck, and validate rate-limit behavior before changing execution order. This PR does not introduce broad parallelism.
5. Preserve the create-outcome safety rule: an ambiguous create must be reconciled with a read-only marker search and must never trigger a second create merely because the marker is not yet visible.

## Platform constraints

Forge user-led invocations have a 25-second maximum runtime. Jira Cloud also applies burst, points-based, and per-issue write rate limits; a 429 response must be handled using its rate-limit metadata and `Retry-After`. See the official [Forge invocation limits](https://developer.atlassian.com/platform/forge/limits-invocation/), [Jira rate-limiting guidance](https://developer.atlassian.com/cloud/jira/platform/rate-limiting/), and [Jira rate-limit implementation guidance](https://developer.atlassian.com/cloud/jira/platform/build-an-app-that-respects-rate-limits/).
