# Approval reservation storage

**Current QA state:** Account 5's final verdict on temporary integrated candidate 407aab5e85d92404c98f6201872aa07f8748e541 is **FAIL**. Its combined workflow passed 150/150 tests, 0 failed and 0 skipped, but the completed-result authorization and retention findings remain open. This document records the current design and a proposed retention policy. It does not claim either finding is fixed.

## Manifest requirement

The resolver source requires a Forge Custom Entity Store entity named `efo-approval`. Add the entity to the existing root `app.storage.entities` section when integrating the original Forge scaffold. Preserve that scaffold's actual app ID, dependency versions, modules and permissions.

The repository does not contain a verified root manifest or package lockfile. This document describes the required declaration; it does not prove that the entity has been registered in a deployed Forge environment.

The expected entity declaration is:

```yaml
app:
  storage:
    entities:
      - name: efo-approval
        attributes:
          schemaVersion:
            type: integer
          cloudId:
            type: string
          clusterId:
            type: string
          analysisId:
            type: string
          targetProjectKey:
            type: string
          status:
            type: string
          reservationToken:
            type: string
          reservedByAccountId:
            type: string
          leaseExpiresAt:
            type: float
          createdAt:
            type: string
          updatedAt:
            type: string
          completedAt:
            type: string
          issueKey:
            type: string
          issueUrl:
            type: string
          intent:
            type: any
          creation:
            type: any
          assignment:
            type: any
          links:
            type: any
          lastError:
            type: string
        indexes:
          - leaseExpiresAt
```

The exact attribute and index declaration must be checked against the latest source and Forge manifest validation during scaffold integration. The existing manifest must also declare the `storage:app` scope required by `@forge/kvs`. Do not create a new app ID or replace the generated manifest to apply this excerpt.

## Snapshot and reservation lifecycle

- Analysis snapshots are scoped to the current Jira account and site.
- A snapshot expires after 30 minutes.
- Approval operations are keyed by Jira site, target project and cluster ID. The operation key uses a SHA-256 digest of that tuple.
- A repeated approval for a completed cluster currently returns the saved result without re-authorizing the target issue in the requesting manager's Jira context. This is the open P1 replay finding. Keep the global site/project/cluster reservation key for duplicate prevention, but read/check the target issue as the current requesting user before returning issue-specific details. On 403 or 404, return a redacted already-processed response with no issue key, URL, assignment/link data or other issue-specific details. Fail closed on other visibility-check errors. Add the cross-manager regression and retest. The latest PR #21 resolver still has this issue. PR #23's frontend can render a minimal redacted response, but does not supply the backend permission read.
- **Open P2 retention finding:** the MVP currently retains full completed records indefinitely, including saved intent, account identifiers, issue key/URL, assignment/link results and execution-pack details. There is no TTL or automatic compaction.
- **Proposed policy, pending project and data-owner approval:** retain detailed saved intent and issue-specific fields for up to **90 days after a completed terminal state**. After that period, compact the record to a durable deduplication tombstone holding the minimum operation identity and terminal state needed to reject another create for the same site/project/cluster operation. Keep the tombstone durable and without a short TTL. Do not delete the tombstone merely because detailed fields reach their retention date. Add a regression proving that a compacted tombstone still prevents duplicate creation.
- The 90-day detail period and the tombstone's final lifetime are proposals, not approved policy or implemented behavior. Do not claim that current storage automatically compacts or expires these records. Account 5's final verdict on candidate `407aab5` is FAIL, and this retention finding remains open.
- Different clusters from the same valid snapshot may be approved in separate invocations.
- The MVP accepts at most one approved cluster per invocation. The shared contract and frontend use the same one-cluster limit.
- Active approval reservations use a five-minute logical lease.
- The initial reservation uses `FAIL_IF_EXISTS`. An expired incomplete reservation can be reclaimed with a conditional transaction.
- Progress updates are conditional on the reservation token so that an older invocation cannot overwrite a newer reservation.
- The saved manager-approved intent remains authoritative. A later request that changes the target project, issue type, summary, owner, link type or customer issue keys receives an intent conflict with the saved and submitted values.

## Persisted operation state

The resolver keeps creation, assignment and customer-link stages separate. A created issue key is saved before assignment or linking begins. A retry resumes the saved intent, skips completed stages and retries only unfinished work.

Every pending response exposes a persisted `creation` object containing:

- `status`
- `outcomeUnknown`
- `reconciliationRequired`
- `code`
- `message`

The frontend offers an ordinary create retry only when the creation status is `failed`, both outcome flags are explicitly false, the error is not `jira_duplicate_marker`, and the operation is not in `needs_reconciliation`. Unknown create outcomes and duplicate marker cases are not retryable through the ordinary create action.

## Recovery behavior

The Jira issue label is a best-effort marker used to recover an uncertain create response. Marker search and issue creation are separate Jira requests and are not one atomic transaction.

- If the issue key has been persisted, retry resumes unfinished assignment and link stages without issuing another create.
- If a create outcome is ambiguous, the resolver persists `needs_reconciliation` and performs read-only marker reconciliation.
- Exactly one visible marker match can be reused to continue recovery.
- An empty marker search is inconclusive because Jira search indexing may be delayed. It does not prove that creation failed.
- Multiple marker matches require manual duplicate reconciliation. No additional create is issued.

## Delivery guarantee

This is not an exactly-once guarantee. Forge reservations serialize application invocations while the logical lease is active, and the Jira label supports best-effort recovery when a create may have succeeded before its response was lost. Jira marker search and issue creation are separate operations. Delayed indexing, network failures or duplicate markers may require manual reconciliation.

## Verification required

Resolver and adapter tests cover concurrency, saved-intent conflicts, lost create responses, duplicate markers, known create failures, assignment retry, partial-link retry and sequential approvals from the same analysis snapshot. These tests use controlled storage and Jira request harnesses. The actual Forge Custom Entity Store transaction behavior, entity registration and Jira permissions must still be verified on an installed test site.
