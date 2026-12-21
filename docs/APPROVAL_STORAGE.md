# Approval reservation storage

The resolver stores analysis snapshots in ordinary KVS and approval operations in a Custom Entity Store entity named `efo-approval`.

The approval entity is required by `src/resolvers/index.js` and is declared under the existing root `app.storage.entities` section in the integrated manifest. PR #34 restored the original registered Forge scaffold without changing its app ID, package identity, modules or permissions. Preserve that existing app identity and platform wiring.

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

The integrated manifest declares the `storage:app` scope required by `@forge/kvs`. Do not create a new app ID or replace the generated manifest; the existing registered app identity and scope set are preserved.

The integrated manifest registers the daily compaction function and maps it to the existing `runApprovalRetention` handler. The following excerpt documents the relevant trigger/function mapping; the merged root manifest remains authoritative:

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

The root `manifest.yml`, Forge entry point and storage declarations are integrated on current `main` `0ff10f8e40983577faaabc104d51749fdb573457` through merged PR #34 and the later integrated PR #32/#23 work. PR #23's exact-head Forge platform run [50830610054](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830610054) passed 140/140 and structural manifest validation. Authenticated Forge CLI lint, authorized deployment, observation of both indexes in ACTIVE state, hosted transaction/persistence checks and scheduled execution remain unverified.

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


## Storage acceptance matrix

This matrix separates deterministic resolver/module tests from acceptance on an installed Forge app. “Unit-tested” means the test runs against the in-memory resolver harness, mocked storage adapters, or the pure retention-pagination helper. It does not mean that the hosted Custom Entity Store has been exercised.

Use synthetic clusters, synthetic Jira issues and two dedicated non-production test users (Manager A and Manager B). Keep raw issue keys, account IDs and saved intent out of retained evidence. For hosted row inspection, use an owner-controlled test harness in the app's authorized storage context; do not infer Custom Entity Store contents from application logs or the Developer Console Storage screen.

### 1. Initial reservation persists immutable originating identity

**Synthetic setup**

- Create one synthetic approval operation for a fixed non-production Jira site, target project and cluster.
- Have Manager A submit the approval and hold the mocked Jira create response after the reservation is written but before an issue key is returned.
- Inspect the reservation while it is still in the pre-creation state.

**Expected storage/result state**

- Exactly one approval row exists at the global site/project/cluster operation key.
- The detailed row is schema version 2 and contains `originatingAccountId` equal to Manager A's account ID.
- The initial `reservedByAccountId` identifies Manager A, a reservation token and lease are present, and `issueKey` is absent while creation is held.
- The originating identity is separate from the mutable lease owner and is not derived from the analysis ID.

**Evidence required**

- Unit evidence: the assertion in `src/resolvers/core.test.mjs` test “cross-manager pre-creation replay is redacted while the originating manager can recover” checks the held-create row, its origin identity and the single operation key.
- Hosted evidence: a sanitized before/after row read from the authorized storage harness, plus the app commit SHA and invocation IDs showing that the row was persisted before the Jira create response.

**Verification status**

- Unit-tested in the in-memory resolver harness.
- Hosted Forge execution is still required to establish that the deployed Custom Entity Store actually persists and returns `originatingAccountId`.

### 2. Lease expiry and recovery preserve originating identity

**Synthetic setup**

- Start with a Manager A reservation and allow its logical five-minute lease to expire.
- Exercise a permitted recovery path using the same originating manager, and separately use Manager B only after an issue key exists and Manager B's current-user visibility check succeeds.
- Capture the row immediately before and after the recovery claim.

**Expected storage/result state**

- The recovery claim may update `reservedByAccountId`, `reservationToken`, `leaseExpiresAt`, status and update timestamps.
- `originatingAccountId` remains Manager A across the recovery.
- The saved approved intent and global operation key remain unchanged; recovery resumes unfinished work and does not create a second Jira issue.
- A manager denied by the current-user visibility check must not acquire the lease or change the reservation token/owner.

**Evidence required**

- Unit evidence: lease recovery and concurrency are covered by “concurrent recovery attempts cannot both take over one expired reservation” and “stale reservation cannot persist over a newer recovery token.” Immutable origin despite a changed mutable owner is asserted by the cross-manager pre-creation replay test; denied cross-manager takeover is asserted by “another manager cannot take over an expired reservation when issue visibility is denied.”
- Hosted evidence: sanitized row snapshots before and after a successful expiry recovery, proving that mutable lease fields changed only as expected while `originatingAccountId` did not; include a denied recovery showing the token and owner unchanged, and verify the Jira issue count remains one.

**Verification status**

- Unit-tested in separate in-memory scenarios for lease recovery, token protection, immutable origin and denied takeover. The combined successful hosted recovery/persistence behavior still requires Forge execution.

### 3. Two-manager authorization and redaction

**Synthetic setup**

- Manager A starts an approval and holds the create response before an issue key exists.
- Manager B submits both an identical replay and a conflicting replay with a different summary or assignee.
- Repeat with an issue key already saved: first make Manager B's current-user Jira issue GET return 403 or 404, then grant Browse permission and repeat with an exact successful visibility result.

**Expected storage/result state**

- Before an issue key exists, only Manager A can receive the saved pending/conflict details. Manager B receives exactly one redacted `created[]` acknowledgement: `{ clusterId, status: "completed", alreadyProcessed: true, redacted: true }`; `pending`, `failures` and `conflicts` are empty.
- A 403, 404, exception, malformed result or non-plain positive result remains redacted. A permitted exact `{ visible: true }` result may return the saved issue-specific details.
- Neither manager can cause a second Jira create for the same operation.

**Evidence required**

- Unit evidence: resolver tests cover the held-create and no-key replay, completed/pending/conflict visibility, claim-loser denial, and denied expired-reservation takeover.
- Adapter integration evidence: PR #28 contains the test “real Jira adapter 403 denies another manager's saved issue replay without leaking details,” wiring the real `createJiraAdapter()` visibility method to the resolver and asserting the minimal redacted result.
- Hosted evidence: sanitized responses for both managers, the Jira current-user permission result for each test, and an issue/create audit proving one Jira issue only.

**Verification status**

- Resolver unit tests and the real-adapter-to-resolver 403 integration test are present.
- Hosted Forge/Jira execution is still required to verify actual installed-app identity, Browse permission behavior and persisted reservation reads.

### 4. Conditional claims and reservation-token protection under concurrency

**Synthetic setup**

- Submit the same site/project/cluster operation from two concurrent manager snapshots while the first create call is held.
- Separately seed an expired reservation, start two concurrent recovery attempts, and pause the winner during an unfinished stage.
- Allow the newer recovery to replace the reservation token, then let the stale invocation attempt a progress write using its old token.

**Expected storage/result state**

- The initial `FAIL_IF_EXISTS` claim produces one reservation for the operation key; only one contender proceeds to create.
- Only one concurrent recovery takes over the expired lease.
- Conditional progress writes accept the current reservation token and reject or leave unchanged any write carrying a stale token.
- The operation remains one logical approval and results in at most one Jira create.

**Evidence required**

- Unit evidence: “concurrent initial claims are serialized and only one manager creates the issue,” “concurrent recovery attempts cannot both take over one expired reservation,” and “stale reservation cannot persist over a newer recovery token.”
- Hosted evidence: overlapping invocation IDs, the persisted winning reservation/token transitions, the stale-write non-mutation, and Jira issue/audit evidence showing no duplicate create.

**Verification status**

- Unit-tested with the in-memory storage harness.
- Hosted Forge execution is required to establish the actual Custom Entity Store conflict policy and conditional transaction behavior under concurrent invocations.

### 5. Retention query pagination and repeated-cursor protection

**Synthetic setup**

- Supply multiple pages of synthetic completed records with distinct cursors, followed by a terminal page.
- In a separate test, return a cursor that has already been seen.

**Expected storage/result state**

- The retention runner requests every page with the same cutoff and page limit, aggregates examined/compacted counts, and terminates when no next cursor is returned.
- A repeated cursor is rejected so the runner cannot loop indefinitely or silently report successful completion.

**Evidence required**

- Unit evidence: “approval retention scheduled runner follows every cursor page” checks a three-page sequence and aggregate counts; “approval retention scheduled runner rejects a repeated cursor” checks the repeated-cursor failure.
- Hosted evidence: a scheduled invocation on the installed app showing the actual Custom Entity Store cursor sequence, page progression and aggregate result for a synthetic data set spanning multiple index pages.

**Verification status**

- The pure pagination helper is unit-tested with mocked pages.
- Hosted Forge execution is still required to verify actual Custom Entity Store index pagination and scheduled-trigger behavior.

### 6. Ninety-day compaction to the five-field tombstone

**Synthetic setup**

- Create a completed schema-version-2 approval record with a synthetic `completedAt` older than the 90-day retention cutoff.
- Run the retention/compaction path using a controlled clock or an approved synthetic fixture. Include a recent completed record as a control that must retain its details.

**Expected storage/result state**

- The expired detailed row is conditionally replaced only while it is still completed and its `completedAt` value still matches the value read.
- The replacement is a schema-version-3 `deduplication_tombstone` with exactly five fields: `schemaVersion`, `recordType`, `operationHash`, `status` and `completedAt`.
- The operation key and hash continue to block duplicate creation. Account IDs, cluster/analysis identifiers, saved intent, issue key/URL, assignment and link details are absent.
- The recent control record remains detailed; no short TTL is applied to the approval entity.

**Evidence required**

- Unit evidence: “90-day compaction replaces completed details with a durable deduplication tombstone” advances the synthetic clock by 91 days and asserts the exact five-field shape and retained operation hash.
- Hosted evidence: sanitized stored-row snapshots before and after compaction, proof of the original `completedAt`, the exact five-field tombstone, and the scheduled invocation ID/outcome. Also verify that a concurrent or changed row is not compacted from stale read data.

**Verification status**

- The 90-day direct-compaction behavior and tombstone shape are unit-tested in the in-memory harness.
- Hosted Forge execution is required to prove conditional Custom Entity Store replacement and scheduled compaction against persisted rows.

### 7. Repeated submission after compaction does not create another Jira issue

**Synthetic setup**

- Complete one synthetic operation, advance beyond 90 days, and compact it to a tombstone.
- After confirming the tombstone is present, submit the same site/project/cluster operation again using a new analysis snapshot; repeat the submission once more.

**Expected storage/result state**

- The existing operation key resolves to the tombstone, so the resolver returns the minimal redacted acknowledgement without exposing expired details.
- The tombstone remains durable and unchanged, and no create request is sent to Jira on either replay.
- The operation remains deduplicated even if the later submission carries a different analysis ID or intent.

**Evidence required**

- Unit evidence: the 90-day compaction test verifies the first post-expiry replay compacts the row to the five-field tombstone, returns a redacted acknowledgement and leaves `createCalls` at one. It does not separately submit a second time after reading the persisted tombstone.
- Hosted evidence: first capture the tombstone through the authorized storage harness; then submit the same operation twice after compaction and retain both redacted responses plus Jira audit evidence showing no additional create requests.

**Verification status**

- Unit-tested for compaction during the first post-expiry replay and prevention of a second create in that replay.
- A separate repeated replay against an already-persisted hosted tombstone still requires Forge execution.

### Hosted storage acceptance boundary

**Integrated-source evidence:** PRs #21, #28, #34, #32 and #23 are merged. Current main is `0ff10f8e40983577faaabc104d51749fdb573457`. PR #23 was merged from exact head `a66aa5aca3c44b3502326bb37f415339f60e79d7` after Account 5's exact-head source/security **PASS** ([review](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/23#pullrequestreview-6443841173)). Its strict PR-head integrated-release run [50831283165](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50831283165) passed 176/176; the post-merge main Application run [50841256170](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50841256170) passed 176/176 as a normal Application workflow. Neither run establishes hosted storage acceptance.

The two declared Custom Entity Store indexes are `leaseExpiresAt` and `by-schema-status-completed-at`. Their declarations and structural manifest validation do not prove their deployed state. Both indexes must be observed in **ACTIVE** state on the explicitly authorized non-production deployment.

**Mocks and unit tests do not establish actual Custom Entity Store transaction or persistence behavior.** They cannot prove that `originatingAccountId` survives a real write/read cycle, that `FAIL_IF_EXISTS` and conditional transactions serialize hosted concurrent invocations, that a stale reservation token is rejected by the hosted store, or that real index pagination and scheduled compaction operate as expected.

A hosted acceptance pass requires an installed non-production Forge app, the real Custom Entity Store entity and both active indexes, actual Jira test users, controlled synthetic records, and retained evidence from an authorized storage harness and invocation logs. It also requires a real scheduled retention-trigger invocation and verification of the persisted 90-day tombstone. Explicit project/data-owner approval for the 90-day detailed-record retention policy is a separate gate and is not recorded.

Until those checks are completed, mark hosted storage acceptance as **not verified** even when all resolver/module tests pass. No diagnostic endpoint or deployment is introduced by this matrix.

