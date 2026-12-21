import Resolver from "@forge/resolver";
import { Filter, FilterConditions, kvs, WhereConditions } from "@forge/kvs";

import * as jiraAdapter from "../jira/adapter.js";
import { analyzeEngineeringFlow } from "../engine/index.mjs";
import { createResolverHandlers } from "./core.mjs";

const APPROVAL_ENTITY = "efo-approval";
const APPROVAL_SCHEMA_VERSION = 2;
const TOMBSTONE_SCHEMA_VERSION = 3;
const APPROVAL_RETENTION_MS = 90 * 24 * 60 * 60 * 1000;
const APPROVAL_RETENTION_BATCH_SIZE = 100;

// Approval records use a Custom Entity Store row so an abandoned reservation
// can be reclaimed with a conditional transaction. KVS TTL deletion is lazy,
// so this intentionally uses a logical lease rather than relying on TTL.
const approvalEntity = kvs.entity(APPROVAL_ENTITY);

async function compactApprovalRecord(key, completedAt, before) {
  const operationHash = key.startsWith("efo:approval:")
    ? key.slice("efo:approval:".length)
    : "";
  if (!/^[a-f0-9]{64}$/u.test(operationHash) ||
      typeof completedAt !== "string" ||
      !Number.isFinite(Date.parse(completedAt)) ||
      !Number.isFinite(Date.parse(before)) ||
      Date.parse(completedAt) >= Date.parse(before)) {
    throw new Error("Approval record is not eligible for retention compaction.");
  }

  const tombstone = {
    schemaVersion: TOMBSTONE_SCHEMA_VERSION,
    recordType: "deduplication_tombstone",
    operationHash,
    status: "completed",
    completedAt
  };
  try {
    await kvs.transact()
      .set(key, tombstone, {
        entityName: APPROVAL_ENTITY,
        conditions: new Filter()
          .and("schemaVersion", FilterConditions.equalTo(APPROVAL_SCHEMA_VERSION))
          .and("status", FilterConditions.equalTo("completed"))
          .and("completedAt", FilterConditions.equalTo(completedAt))
      })
      .execute();
    return { record: tombstone, compacted: true };
  } catch (error) {
    const current = await approvalEntity.get(key);
    if (current?.schemaVersion === TOMBSTONE_SCHEMA_VERSION &&
        current.recordType === "deduplication_tombstone" &&
        current.operationHash === operationHash) {
      return { record: current, compacted: false };
    }
    if (current && (
      current.schemaVersion !== APPROVAL_SCHEMA_VERSION ||
      current.status !== "completed" ||
      current.completedAt !== completedAt
    )) {
      return { record: current, compacted: false };
    }
    throw error;
  }
}

const store = {
  get: (key) => kvs.get(key),
  set: (key, value) => kvs.set(key, value, {
    ttl: { unit: "MINUTES", value: 30 }
  }),
  getApproval: (key) => approvalEntity.get(key),
  compactApprovalRecord: (key, record) =>
    compactApprovalRecord(key, record.completedAt, record.before),
  async compactExpiredApprovals({ before, limit = APPROVAL_RETENTION_BATCH_SIZE, cursor }) {
    let query = approvalEntity.query()
      .index("by-schema-status-completed-at", {
        partition: [APPROVAL_SCHEMA_VERSION, "completed"]
      })
      .where(WhereConditions.lessThan(before))
      .limit(Math.min(Math.max(limit, 1), APPROVAL_RETENTION_BATCH_SIZE));
    if (cursor) query = query.cursor(cursor);
    const page = await query.getMany();

    let compacted = 0;
    for (const item of page.results) {
      const record = item.value;
      if (record?.schemaVersion !== APPROVAL_SCHEMA_VERSION ||
          record.status !== "completed" ||
          typeof record.completedAt !== "string" ||
          record.completedAt >= before) {
        continue;
      }
      const result = await compactApprovalRecord(item.key, record.completedAt, before);
      if (result.compacted) compacted += 1;
    }
    return {
      examined: page.results.length,
      compacted,
      nextCursor: page.nextCursor
    };
  },
  async claimApproval(key, value, { now }) {
    try {
      await approvalEntity.set(key, value, { keyPolicy: "FAIL_IF_EXISTS" });
      return { claimed: true, record: value };
    } catch (initialError) {
      const existing = await approvalEntity.get(key);
      if (!existing) throw initialError;
      if (existing.status === "completed" || existing.leaseExpiresAt > now) {
        return { claimed: false, record: existing };
      }

      try {
        await kvs.transact()
          .set(key, value, {
            entityName: APPROVAL_ENTITY,
            conditions: new Filter()
              .and("leaseExpiresAt", FilterConditions.lessThan(now))
              .and("status", FilterConditions.notEqualTo("completed"))
          })
          .execute();
        return { claimed: true, record: value, recovered: true };
      } catch (recoveryError) {
        const latest = await approvalEntity.get(key);
        if (latest?.reservationToken === value.reservationToken) {
          return { claimed: true, record: value, recovered: true };
        }
        if (latest) return { claimed: false, record: latest };

        // The row may have expired and been physically removed between reads.
        // FAIL_IF_EXISTS arbitrates the recreate attempt.
        try {
          await approvalEntity.set(key, value, { keyPolicy: "FAIL_IF_EXISTS" });
          return { claimed: true, record: value, recovered: true };
        } catch (recreateError) {
          const winner = await approvalEntity.get(key);
          if (winner) return { claimed: false, record: winner };
          throw recoveryError ?? recreateError;
        }
      }
    }
  },
  async updateApproval(key, reservationToken, value) {
    try {
      await kvs.transact()
        .set(key, value, {
          entityName: APPROVAL_ENTITY,
          conditions: new Filter().and(
            "reservationToken",
            FilterConditions.equalTo(reservationToken)
          )
        })
        .execute();
      return true;
    } catch (error) {
      const latest = await approvalEntity.get(key);
      if (latest?.reservationToken !== reservationToken) return false;
      throw error;
    }
  }
};

const handlers = createResolverHandlers({
  adapter: jiraAdapter,
  analyze: analyzeEngineeringFlow,
  store
});

export async function runApprovalRetention() {
  const before = new Date(Date.now() - APPROVAL_RETENTION_MS).toISOString();
  let examined = 0;
  let compacted = 0;
  let cursor;
  do {
    const batch = await store.compactExpiredApprovals({
      before,
      limit: APPROVAL_RETENTION_BATCH_SIZE,
      cursor
    });
    examined += batch.examined;
    compacted += batch.compacted;
    cursor = batch.nextCursor;
  } while (cursor);
  return { examined, compacted };
}

const resolver = new Resolver();

for (const [name, handler] of Object.entries(handlers)) {
  resolver.define(name, ({ payload, context }) => handler(payload, context));
}

export const handler = resolver.getDefinitions();
