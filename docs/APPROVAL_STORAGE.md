# Approval reservation storage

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
- A repeated approval for a completed cluster returns the saved result. The current completed-record replay path has an open P1 QA finding: it does not yet re-authorize the target issue in the requesting manager's Jira context before returning stored issue-specific details. Keep the global reservation key for duplicate prevention, but redact the saved result when the replaying manager cannot browse the target issue. See the release blocker register.
- **Open P2 retention finding:** the MVP currently retains full completed records indefinitely, including saved intent, account identifiers, issue key/URL and assignment/link details. There is no TTL or automatic compaction. Before release, a product/data owner must approve a retention period for detailed fields. Completed operations should then be compacted to a durable deduplication tombstone that preserves operation identity and terminal state long enough to prevent another Jira create. Do not put a short TTL on the entire approval record.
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
