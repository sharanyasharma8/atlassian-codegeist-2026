import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parse } from "yaml";

const manifest = parse(readFileSync(new URL("../manifest.yml", import.meta.url), "utf8"));
const validator = readFileSync(new URL("./validate-forge-manifest.mjs", import.meta.url), "utf8");

test("efo-approval declares originatingAccountId and requires it in platform validation", () => {
  const approvalEntity = manifest.app?.storage?.entities?.find(
    (entity) => entity.name === "efo-approval"
  );

  assert.equal(
    approvalEntity?.attributes?.originatingAccountId?.type,
    "string",
    "efo-approval must persist the immutable originating Jira account identity"
  );
  assert.match(
    validator,
    /^\s*originatingAccountId:\s*"string",?\s*$/mu,
    "the structural validator must require originatingAccountId as a string"
  );
});
