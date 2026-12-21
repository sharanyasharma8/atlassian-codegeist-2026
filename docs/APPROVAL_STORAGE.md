# Approval reservation storage

The resolver stores analysis snapshots in ordinary KVS and approval operations in a Custom Entity Store entity named `efo-approval`.

The approval entity is required by `src/resolvers/index.js`. Add this entity under the existing root `app.storage.entities` section when integrating the existing Forge scaffold. Preserve the scaffold's actual app ID, dependency versions, modules, and permissions.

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
          cloudId:
            type: string
          originatingAccountId:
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

The existing Forge manifest must also declare the `storage:app` scope required by `@forge/kvs`. Do not create a new app ID or replace the generated manifest to apply this excerpt.

The manifest scaffold must also register the daily compaction function. Merge this fragment into the existing `modules` section when the original manifest is restored; preserve its existing app identity and modules:

```yaml
modules:
  scheduledTrigger:
    - key: approval-retention-daily
      function: approval-retention
      interval: day
  function:
    - key: approval-retention
      handler: src/resolvers/index.runApprovalRetention
      timeoutSeconds: 900
```

The repository currently has no root `manifest.yml`, so the scheduled trigger cannot be activated or Forge-validated from this branch alone.

## Reservation and recovery

- The operation key is `efo:approval:` plus a SHA-256 digest of the Jira site, target project, and cluster ID tuple. It is independent of the initiating account and analysis ID, and uses only Forge-supported storage-key characters.
- Detailed approval records use `schemaVersion: 2`. Before comparing intent, returning a completed result, or reclaiming an expired lease, the resolver accepts only this version. Missing or unsupported versions fail closed with `unsupported_approval_schema_version`; records are not implicitly migrated or interpreted as version 2. Compacted tombstones use `schemaVersion: 3` and a strict five-field shape.
- The initial claim uses `kvs.entity("efo-approval").set(key, record, { keyPolicy: "FAIL_IF_EXISTS" })`. Forge applies the write conflict policy to the individual key atomically.
- Active reservations have a five-minute logical lease. The lease is stored as a float epoch timestamp in milliseconds.
- A stale reservation is reclaimed using a Custom Entity Store transaction whose conditions require the stored lease to be expired and the operation not to be completed. Concurrent reclaimers cannot both satisfy the condition after the first transaction replaces the lease.
- Every progress update is a conditional transaction requiring the caller's reservation token. A stale invocation cannot overwrite a newer reservation's state.
- The analysis snapshot key also uses a SHA-256 digest over the kind, site ID, Jira account ID, and snapshot ID. This avoids percent-encoded account IDs (for example, IDs containing colons) in Forge keys. Approval verifies the stored snapshot ID, account, site, schema version, finite expiry timestamp, target project and complete-analysis flag before any Jira write.
- Before the Jira create request, the resolver durably writes a `creating` / `in_progress` state. The returned Jira issue key is then saved immediately, before assignment or linking. Creation, assignment, and issue-link outcomes are stored separately.
- If the create request may have reached Jira but no definitive response/key was persisted, the operation moves to `needs_reconciliation`. Recovery calls the read-only `reconcileEngineeringIssue` adapter method. A single visible marker match resumes from that issue; empty, failed, malformed, or duplicate marker searches remain inconclusive and never trigger another automatic create.
- An approval reservation freezes the original manager-approved write intent. A request from another snapshot must match target project, issue type, summary, owner, link type, and customer issue keys. An `approval_intent_conflict` returns every changed field with saved and submitted values; the existing intent is never silently replaced.
- The MVP accepts at most one approved cluster per resolver invocation (`MAX_APPROVED_CLUSTERS_PER_INVOCATION = 1`). Additional clusters must be submitted in separate invocations until live Forge performance is measured.
- Recovery resumes the saved manager-approved intent. It skips completed stages, retries assignment when necessary, and retries link checks. The Jira adapter checks existing links before creating missing ones.
- Each reservation stores an immutable `originatingAccountId` on initial claim. Lease recovery may update `reservedByAccountId`, but must preserve `originatingAccountId`; authorization never uses the mutable reservation owner. Before an issue key exists, only the originating manager may read the saved reservation intent or receive its pending/conflict response. A different manager, or a legacy reservation without an origin identity, receives the minimal redacted acknowledgement and no saved details.
- Once an issue key exists, the resolver calls `checkEngineeringIssueVisibility({ issueKey })` in the requesting manager's current Jira user context. The only accepted success result is exactly `{ visible: true }`. Jira 403/404, thrown network/5xx errors, missing methods, and malformed or extended result objects all fail closed with the minimal redacted `created[]` acknowledgement. This gate runs before completed-result, pending-recovery and intent-conflict paths can expose saved issue data. The site/project/cluster reservation key remains global and account-independent.
- **Retention policy:** retain the full approval record for 90 days after `completedAt`. After that window, conditionally replace it with a durable version-3 deduplication tombstone containing only `schemaVersion`, `recordType`, the SHA-256 operation hash, terminal `status`, and `completedAt`. The tombstone contains no Jira account IDs, cluster or analysis identifiers, saved intent, issue key/URL, assignment or link results. Keep the existing operation key unchanged; a tombstone always blocks creation, even when a later submission's intent differs, because detailed intent has expired and duplicate prevention takes precedence.
- Compaction queries the `by-schema-status-completed-at` index for schema-version-2 completed records older than the cutoff, and conditionally writes each tombstone only while the row is still completed and its `completedAt` value still matches the value read. The daily trigger follows each returned query cursor until all pages are consumed and rejects a repeated cursor rather than looping forever. This cursor iteration is covered by a resolver unit test; Forge Custom Entity Store query and scheduled-trigger runtime behavior still require the installed-app acceptance check. Since index queries are eventually consistent, the resolver also compacts an expired completed record directly before replaying it if an index query missed it. A daily scheduled trigger calls `runApprovalRetention` from `src/resolvers/index.js`; `getDashboardData` and `approveRecommendations` also compact a bounded batch opportunistically. No short TTL is applied to approval records.

## Approval response contract

A replay whose saved issue is not visible in the current Jira user context returns one minimal `created[]` acknowledgement: `{ clusterId, status: "completed", alreadyProcessed: true, redacted: true }`. It does not return a companion pending, failure or conflict entry. It omits issue keys and URLs, saved assignee data, issue-link results and conflict details. A replay after detail compaction returns the same redacted acknowledgement without an authorization lookup because the tombstone contains no issue-specific data.

Every valid `approveRecommendations` invocation returns the same top-level shape:

```js
{
  created: [],
  failures: [],
  pending: [],
  conflicts: []
}
```

- `created[]` contains an operation only after its Jira issue key has been persisted. Assignment and linking failures do not remove that issue from `created[]`.
- `pending[]` contains incomplete or active operations. An operation with a persisted issue key can appear in both `created[]` and `pending[]`; those entries refer to one operation, not two creates. A create failure without an issue key appears in `pending[]` with its saved creation outcome.
- Every `pending[].creation` has exactly these contract fields: `status`, `outcomeUnknown`, `reconciliationRequired`, `code`, and `message`. The resolver normalizes the two flags to booleans and absent code/message values to `null`.
- `failures[]` reports a stage-specific failure. `conflicts[]` reports an intent conflict with the complete saved and submitted intent plus `changedFields[]` entries shaped as `{ field, savedValue, submittedValue }`.

Creation outcome flags have separate meanings:

- `outcomeUnknown: true` means the create request may have reached Jira, but its result cannot be confirmed. Network loss and HTTP 5xx create responses use this state.
- `reconciliationRequired: true` means the adapter explicitly requires reconciliation. Multiple existing issues with the same marker use this state while `outcomeUnknown` remains false.
- The flags are not interchangeable. A duplicate marker can have `outcomeUnknown: false` and `reconciliationRequired: true`; an ambiguous HTTP 503 can have `outcomeUnknown: true` and `reconciliationRequired: false`.
- Neither `needs_reconciliation` nor either true flag allows an ordinary create retry. Recovery performs read-only marker reconciliation. An empty marker search remains inconclusive and never triggers another create.
- A create retry is allowed only after a definitive failure when `pending[].creation.status === "failed"`, both outcome flags are explicitly false, and the matching failure is at `stage: "create"` with no `jira_duplicate_marker` code.
- Once an issue key is saved, recovery never calls create again. It retries unfinished assignment and link work using the saved approved intent.

The one-cluster limit is `MAX_APPROVED_CLUSTERS_PER_INVOCATION` in `src/shared/contracts.mjs`. The resolver and frontend approval validator import that same constant. Additional eligible clusters are submitted in separate calls using the same unexpired analysis ID.

## Delivery guarantee

This is not an exactly-once guarantee. The Forge reservation serializes application invocations while the logical lease is active, and the Jira label is used for best-effort recovery if a create request may have succeeded before the response was lost. Jira's marker search and issue-creation request are separate operations, not one atomic Jira transaction. A delayed search-index result or an ambiguous network failure can still require duplicate inspection and manual reconciliation.

## Verification required

The resolver tests cover account and site snapshot isolation, stale and malformed snapshots, simultaneous managers, immutable originating-manager authorization for no-key reservations, identical and conflicting cross-manager pre-creation replays, same-manager pending/conflict behavior, current-user visibility checks for completed, pending and conflict replays, redacted 403/404/transient/malformed results, authorized manager replay, scheduled cleanup cursor pagination, 90-day tombstone compaction and duplicate prevention, known and ambiguous create failures, duplicate markers, inconsistent persisted reconciliation flags, unsupported approval-record schema versions, interrupted creates, stale-token protection, assignment failure, partial link recovery, and sequential approvals from one analysis. The actual Forge deployment must still verify the `efo-approval` entity registration, KVS transaction behavior, and Jira permissions on a test site.
