import assert from "node:assert/strict";
import test from "node:test";

import { buildExecutionPackPreview } from "./execution-pack.mjs";

test("historical Jira issues stay attributed to the original recommendation after owner reassignment", () => {
  const items = buildExecutionPackPreview(
    {
      title: "Recurring export timeout",
      customerIssueKeys: ["SUP-1", "SUP-2"],
      sharedTerms: ["export", "timeout"],
      clusterExplanation: "Both reports show the same timeout."
    },
    { accountId: "owner-2", displayName: "Manager Selected Owner" },
    { openAssignedIssueCount: 4, overdueAssignedIssueCount: 1 },
    {
      scope: {
        customerProjectKeys: ["SUP"],
        engineeringProjectKeys: ["ENG"],
        lookbackDays: 90
      }
    },
    {
      chosenDeveloper: { accountId: "owner-1", displayName: "Original Recommended Owner" },
      relatedHistoricalIssueKeys: ["ENG-10", "ENG-11"]
    }
  );

  const valueFor = (title) => items.find((item) => item.title === title)?.value;

  assert.equal(valueFor("Original recommended developer"), "Original Recommended Owner (owner-1)");
  assert.equal(
    valueFor("Historical assignment evidence supporting the original recommendation"),
    "ENG-10, ENG-11"
  );
  assert.equal(valueFor("Manager-selected final owner"), "Manager Selected Owner (owner-2)");
  assert.equal(
    valueFor("Recorded unresolved assigned work for the manager-selected final owner at analysis time"),
    4
  );
  assert.equal(
    valueFor("Recorded overdue assigned work for the manager-selected final owner at analysis time"),
    1
  );
});
