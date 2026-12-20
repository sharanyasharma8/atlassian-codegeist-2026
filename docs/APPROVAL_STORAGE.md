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

The existing Forge manifest must also declare the `storage:app` scope required by `@forge/kvs`. Do not create a new app ID or replace the generated manifest to apply this excerpt.

## Reservation and recovery

- The operation key is `efo:approval:` plus a SHA-256 digest of the Jira site, target project, and cluster ID tuple. It is independent of the initiating account and analysis ID, and uses only Forge-supported storage-key characters.
- The initial claim uses `kvs.entity("efo-approval").set(key, record, { keyPolicy: "FAIL_IF_EXISTS" })`. Forge applies the write conflict policy to the individual key atomically.
- Active reservations have a five-minute logical lease. The lease is stored as a float epoch timestamp in milliseconds.
- A stale reservation is reclaimed using a Custom Entity Store transaction whose conditions require the stored lease to be expired and the operation not to be completed. Concurrent reclaimers cannot both satisfy the condition after the first transaction replaces the lease.
- Every progress update is a conditional transaction requiring the caller's reservation token. A stale invocation cannot overwrite a newer reservation's state.
- The analysis snapshot key also uses a SHA-256 digest over the kind, site ID, Jira account ID, and snapshot ID. This avoids percent-encoded account IDs (for example, IDs containing colons) in Forge keys.
- Before the Jira create request, the resolver durably writes a `creating` / `in_progress` state. The returned Jira issue key is then saved immediately, before assignment or linking. Creation, assignment, and issue-link outcomes are stored separately.
- If the create request may have reached Jira but no definitive response/key was persisted, the operation moves to `needs_reconciliation`. Recovery calls the read-only `reconcileEngineeringIssue` adapter method. A single visible marker match resumes from that issue; empty, failed, malformed, or duplicate marker searches remain inconclusive and never trigger another automatic create.
- An approval reservation freezes the original manager-approved write intent. A request from another snapshot must match target project, issue type, summary, owner, link type, and customer issue keys. An `approval_intent_conflict` returns every changed field with saved and submitted values; the existing intent is never silently replaced.
- The MVP accepts at most one approved cluster per resolver invocation (`MAX_APPROVED_CLUSTERS_PER_INVOCATION = 1`). Additional clusters must be submitted in separate invocations until live Forge performance is measured.
- Recovery resumes the saved manager-approved intent. It skips completed stages, retries assignment when necessary, and retries link checks. The Jira adapter checks existing links before creating missing ones.
- Completed records are retained to make repeated approvals return the existing issue rather than create a second one.

## Delivery guarantee

This is not an exactly-once guarantee. The Forge reservation serializes application invocations while the logical lease is active, and the Jira label is used for best-effort recovery if a create request may have succeeded before the response was lost. Jira's marker search and issue-creation request are separate operations, not one atomic Jira transaction. A delayed search-index result or an ambiguous network failure can still require duplicate inspection and manual reconciliation.

## Verification required

The resolver tests cover simultaneous managers, completed retries, lost create responses, assignment failure, and partial link recovery. The actual Forge deployment must still verify the `efo-approval` entity registration, KVS transaction behavior, and Jira permissions on a test site.
