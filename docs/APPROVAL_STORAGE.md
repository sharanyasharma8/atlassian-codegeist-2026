# Approval reservation storage

**Current QA state:** PR #21 head `d5d529c7e231ae370d8d61675a953f3f9722a747` passed 115/115 application and 9/9 contract tests. Account 5's independent review marks resolver/security logic PASS, not final release sign-off. The no-key cross-manager privacy path now checks immutable `originatingAccountId`; another manager receives only the minimal redacted acknowledgement. Existing issue details require a strict current-user visibility result. PR #28 head `686e2694c30672fa7a31dc7240ceb11b77a563c0` passed 125/125 application and 9/9 contract tests, and its visibility adapter API has passed direct tests, but the real adapter-to-resolver denial regression and rebase remain outstanding. PR #34's draft manifest is missing `originatingAccountId: string`. The 90-day compaction tests pass, but project/data-owner approval and live Forge Custom Entity Store behavior remain unverified. The historical FAIL verdict on candidate `407aab5` applies only to that older candidate.

## Manifest requirement

The resolver requires a Forge Custom Entity Store entity named `efo-approval`. Draft PR #34 now carries a root `manifest.yml`, package configuration and lockfile while preserving the registered App ID. Those files are not integrated into accepted main and the branch remains based on an older backend head.

The current PR #34 manifest declares the entity, retention attributes and indexes, but it is missing `originatingAccountId: string`. The backend now persists this immutable identity on the initial reservation and uses it to restrict no-issue-key replay. Add the attribute to the manifest and make structural validation require it before PR #34 is integrated.

The expected entity schema includes:

```yaml
app:
  storage:
    entities:
      - name: efo-approval
        attributes:
          schemaVersion:
            type: integer
          recordType:
            type: string
          operationHash:
            type: string
          originatingAccountId:
            type: string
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
          - name: by-schema-status-completed-at
            partition:
              - schemaVersion
              - status
            range:
              - completedAt
```

The PR #34 platform workflow [50791364306](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50791364306) passed structural validation and 108 application tests, but authenticated Forge CLI lint was skipped because credentials were unavailable. No live entity registration or scheduled retention execution has been verified. Preserve the registered app ID and do not create or register a replacement app.

## Snapshot and reservation lifecycle

- Analysis snapshots are scoped to the current Jira account and site.
- A snapshot expires after 30 minutes.
- Approval operations are keyed by Jira site, target project and cluster ID. The operation key uses a SHA-256 digest of that tuple.
- PR #21 head `d5d529c7e231ae370d8d61675a953f3f9722a747` checks target-issue visibility in the requesting manager's Jira context before returning saved issue-specific details. Only a plain object containing exactly `{ visible: true }` authorizes disclosure. Denied, thrown, malformed or non-plain results produce the minimal redacted acknowledgement. Account 5's independent resolver/security review is PASS. The adapter method `checkEngineeringIssueVisibility({ issueKey })` is implemented and directly tested on PR #28 head `686e2694c30672fa7a31dc7240ceb11b77a563c0`; however, PR #28 remains on an old base and the actual adapter-to-resolver denial test is still required. Preserve the global site/project/cluster reservation key.
- **Pre-creation privacy correction:** when a reservation has no Jira issue key, the resolver relies on immutable `originatingAccountId` rather than an issue visibility read. Only the originating manager may receive saved pending/conflict intent. Another manager receives one minimal redacted `created[]` acknowledgement and no companion same-cluster pending/failure/conflict details. The held-create cross-manager test, changed-owner test and exact response assertion pass on PR #21 head `d5d529c7e231ae370d8d61675a953f3f9722a747`; Account 5's resolver/security review is PASS.
- Completed operations retain detailed saved intent and issue-specific fields for up to 90 days after terminal completion. The PR #21 implementation conditionally compacts older records to a schema-version-3 tombstone containing only schema version, record type, operation hash, terminal status and completion timestamp. A branch regression proves that the compacted tombstone still prevents duplicate creation.
- The 90-day detail period and tombstone lifetime still require explicit project and data-owner approval. Backend unit tests cover cursor pagination, repeated-cursor rejection, the five-field schema-version-3 tombstone and replay after compaction. PR #34 now carries the draft daily scheduled trigger and retention index, but the manifest is missing `originatingAccountId`, the branch is not rebased/integrated, authenticated Forge lint was skipped, and live Custom Entity Store compaction and scheduled execution have not been verified.
- Different clusters from the same valid snapshot may be approved in separate invocations.
- The MVP accepts at most one approved cluster per invocation. The shared contract and frontend use the same one-cluster limit.
- Active approval reservations use a five-minute logical lease.
- The initial reservation uses FAIL_IF_EXISTS. An expired incomplete reservation can be reclaimed with a conditional transaction.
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
