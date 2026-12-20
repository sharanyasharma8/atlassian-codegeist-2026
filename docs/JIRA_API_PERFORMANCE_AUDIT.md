# Jira API performance audit

## Scope and method

This is a request-count and control-flow audit of the Jira adapter and approval resolver in the Account 1 recovery branch. It is not a live latency benchmark: no Jira tenant, Forge invocation trace, or production request timings were available. Counts below are derived from the existing loop bounds, page limits, and endpoint calls; actual latency must be measured on the installed Forge app.

## Dashboard retrieval

Let:

- (C) be the selected customer-project count.
- (E) be the selected engineering-project count.
- (C \geq 1), (E \geq 1), and (C + E \leq 4).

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

This excludes retries. Read requests may be attempted twice after one transient network failure or 5xx response; a 429 is retried only once when `Retry-After` is at most one second. In the theoretical case where all 24 logical calls need a retry, the request count can reach 48, plus retry delay.

### Serial execution and latency risk

The adapter currently processes each project in `searchProjects` sequentially, awaits the four data-source passes sequentially, follows each pagination token sequentially, then retrieves changelogs and assignable users. The 24-call upper-bound path is therefore predominantly serial, not 24 parallel requests.

A 25-second invocation gives only about **1.04 seconds per logical Jira call** across 24 serial calls, before analysis CPU, Forge startup/serialization, KVS work, and any retry delay. Some calls will be quicker and some slower, but this leaves little headroom. The historical bulk changelog call and the JQL passes are the most likely dashboard bottlenecks: they can each return large datasets, and the changelog stage may span three sequential pages.

**Assessment:** four projects may complete inside 25 seconds on a fast Jira site and a warm invocation, but the current implementation cannot credibly guarantee it for the worst-case four-project selection. The bound is a request-count ceiling, not a latency guarantee. No retrieval behavior or concurrency was changed in this audit because there is no live trace demonstrating which call dominates in practice.

## Approval and Jira writes

Before processing clusters, the resolver validates the target project's creation metadata and assignable users. `getProjectCreationMetadata` runs issue-type lookup and link-type lookup concurrently; assignable-user lookup runs alongside it. This is 3 logical calls normally, or 4 if issue-type metadata requires its second page.

For one newly created cluster with 25 customer issues, expected Jira calls are:

| Step | Calls | Notes |
|---|---:|---|
| Marker preflight search | 1 | Read-only JQL lookup |
| Create engineering issue | 1 | Only when no marker match exists |
| Assign issue | 1 | Separate write after issue-key persistence |
| Read existing issue links | 1 | Fail-closed idempotency preflight |
| Resolve link type | 1 | Currently repeated inside each cluster link call |
| Create customer links | Up to 25 | Sequential writes; bounded by `MAX_LINKED_CUSTOMER_ISSUES` |
| **Per-cluster total** | **Up to 30** | Excludes recovery lookup |

Add the 3–4 preflight calls and an initial approval is about **33–34 Jira calls for one maximum-link cluster**. A marker reuse skips the create POST, while recovery from an uncertain create adds a read-only marker reconciliation call on the later invocation.

The link writes are sequential because `linkCustomerIssues` awaits each POST in its loop. They are the likely slowest stage in a maximum-link approval. Each customer link is an independent write and is deliberately not blindly retried. Assignment is also a separate sequential step so the resolver can persist the created issue key first.

The resolver loops through `approvedClusters` sequentially. The shared approval validator requires a non-empty array and rejects duplicate cluster IDs, but it currently has no maximum cluster count. Thus the four-project dashboard limit does **not** bound the number of clusters approved in one invocation. With (N) new clusters each linking 25 customers, the upper bound is approximately (4 + 30N) logical Jira calls, with sequential writes; a multi-cluster approval can exceed 25 seconds even when its dashboard analysis fit.

The adapter also resolves link types once in approval metadata and then calls `listIssueLinkTypes` again from each `linkCustomerIssues` invocation. That repeated request is an avoidable cost, but changing the write interface or caching strategy should be coordinated with Account 1 and validated with a trace.

## Recommendations

1. Measure per-endpoint p50/p95 latency and total resolver duration on the installed Forge app, separating the four JQL passes, bulk changelog pages, user lookup, create, assignment, link preflight, link-type lookup, and each link write.
2. Add an explicit maximum number of approved clusters per resolver invocation. The bound should be chosen from measured p95 latency and the customer-link cap, not guessed from the four-project analysis limit.
3. Consider avoiding the repeated link-type lookup once the resolver has already validated the selected type, but make that a coordinated interface change.
4. If measured dashboard time exceeds budget, consider bounded parallelism for independent project searches while retaining sequential pagination within each search. Add a concurrency cap and test rate-limit behavior before changing retrieval execution.
5. Preserve the existing create-outcome safety rule: an ambiguous create must be reconciled with a read-only marker search and must never trigger a second create merely because the marker is not yet visible.

## Platform constraints

Forge user-led invocations have a 25-second maximum runtime. Jira Cloud also applies burst, points-based, and per-issue write rate limits; a 429 response must be handled using its rate-limit metadata and `Retry-After`. See the official [Forge invocation limits](https://developer.atlassian.com/platform/forge/limits-invocation/), [Jira rate-limiting guidance](https://developer.atlassian.com/cloud/jira/platform/rate-limiting/), and [Jira rate-limit implementation guidance](https://developer.atlassian.com/cloud/jira/platform/build-an-app-that-respects-rate-limits/).
