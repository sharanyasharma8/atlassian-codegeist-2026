import Resolver from "@forge/resolver";
import { kvs } from "@forge/kvs";

import * as jiraAdapter from "../jira/adapter.js";
import { analyzeEngineeringFlow } from "../engine/index.mjs";
import { createResolverHandlers } from "./core.mjs";

const handlers = createResolverHandlers({
  adapter: jiraAdapter,
  analyze: analyzeEngineeringFlow,
  store: {
    get: (key) => kvs.get(key),
    set: (key, value) => kvs.set(key, value, {
      ttl: { unit: "MINUTES", value: 30 }
    })
  }
});

const resolver = new Resolver();

for (const [name, handler] of Object.entries(handlers)) {
  resolver.define(name, ({ payload, context }) => handler(payload, context));
}

export const handler = resolver.getDefinitions();
