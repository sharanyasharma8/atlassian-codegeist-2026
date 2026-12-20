import Resolver from "@forge/resolver";
import { Filter, FilterConditions, kvs } from "@forge/kvs";

import * as jiraAdapter from "../jira/adapter.js";
import { analyzeEngineeringFlow } from "../engine/index.mjs";
import { createResolverHandlers } from "./core.mjs";

const APPROVAL_ENTITY = "efo-approval";

// Approval records use a Custom Entity Store row so an abandoned reservation
// can be reclaimed with a conditional transaction. KVS TTL deletion is lazy,
// so this intentionally uses a logical lease rather than relying on TTL.
const approvalEntity = kvs.entity(APPROVAL_ENTITY);

const store = {
  get: (key) => kvs.get(key),
  set: (key, value) => kvs.set(key, value, {
    ttl: { unit: "MINUTES", value: 30 }
  }),
  getApproval: (key) => approvalEntity.get(key),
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

const resolver = new Resolver();

for (const [name, handler] of Object.entries(handlers)) {
  resolver.define(name, ({ payload, context }) => handler(payload, context));
}

export const handler = resolver.getDefinitions();
