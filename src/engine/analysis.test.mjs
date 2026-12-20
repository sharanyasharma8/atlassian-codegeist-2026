import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

import {
  analyzeEngineeringFlow,
  buildDeveloperSummaries,
  clusterCustomerIssues,
  cosineSimilarity,
  matchEngineeringCoverage,
  normalizeText,
  recommendDevelopers,
  tokenize
} from "./index.mjs";

const here = dirname(fileURLToPath(import.meta.url));

function makeIssue(key, summary, description = "", fields = {}) {
  return {
    key,
    summary,
    description,
    priority: "Medium",
    statusCategoryKey: "new",
    issueLinks: [],
    ...fields
  };
}

function issueKeys(clusters) {
  return clusters
    .filter((cluster) => cluster.ticketCount > 1)
    .map((cluster) => cluster.customerIssueKeys.join(","))
    .sort();
}

function vector(tokens) {
  const weights = new Map(tokens.map((token) => [token, 1]));
  const magnitude = Math.sqrt(tokens.length);
  for (const [token, weight] of weights) weights.set(token, weight / magnitude);
  return weights;
}

test("normalizes Unicode and tokenizes technical terms", () => {
  assert.equal(normalizeText("  ＡＰＩ-Key, TIMEOUT!  "), "api key timeout");
  assert.deepEqual(tokenize("OAuth2 API-key 504"), ["oauth2", "api", "key"]);
});

test("cosine similarity handles empty and normalized sparse vectors", () => {
  assert.equal(cosineSimilarity(new Map(), new Map([["api", 1]])), 0);
  assert.ok(Math.abs(cosineSimilarity(vector(["api", "timeout"]), vector(["api", "timeout"])) - 1) < 1e-12);
  assert.equal(cosineSimilarity(vector(["api"]), vector(["database"])), 0);
  assert.throws(() => cosineSimilarity([], new Map()), TypeError);
});

test("empty descriptions use summaries and do not cause failures", () => {
  const issues = [
    makeIssue("CUST-1", "Large CSV export timeout", ""),
    makeIssue("CUST-2", "Large CSV export timeout", "")
  ];
  const clusters = clusterCustomerIssues(issues);
  assert.equal(clusters.length, 1);
  assert.deepEqual(clusters[0].customerIssueKeys, ["CUST-1", "CUST-2"]);
});

test("very short and empty issues stay separate", () => {
  const issues = [
    makeIssue("CUST-1", "UI", ""),
    makeIssue("CUST-2", "OK", ""),
    makeIssue("CUST-3", "", "")
  ];
  const clusters = clusterCustomerIssues(issues);
  assert.equal(clusters.length, 3);
  assert.ok(clusters.every((cluster) => cluster.ticketCount === 1));
});

test("unrelated issues are not grouped", () => {
  const issues = [
    makeIssue("CUST-1", "Payment authorization duplicated after retry", "Two card authorizations appear for one order."),
    makeIssue("CUST-2", "Profile image remains outdated", "The avatar cache keeps showing the previous image."),
    makeIssue("CUST-3", "Login verification code expires", "The email arrives after the code validity period.")
  ];
  const clusters = clusterCustomerIssues(issues);
  assert.equal(clusters.length, 3);
});

test("similar but different themes remain separate", () => {
  const issues = [
    makeIssue("CUST-1", "Invoice PDF download denied", "Delegated billing users receive an access error when downloading an invoice document.", { labels: ["billing", "documents"] }),
    makeIssue("CUST-2", "Billing webhook delivered twice", "A partner receives duplicate invoice notifications after a slow acknowledgement.", { labels: ["billing", "webhooks"] })
  ];
  const clusters = clusterCustomerIssues(issues);
  assert.equal(clusters.length, 2);
});

test("duplicate tickets form one explainable cluster", () => {
  const issues = [
    makeIssue("CUST-1", "CSV export times out for large reports", "Large CSV report exports fail with a gateway timeout."),
    makeIssue("CUST-2", "CSV export times out for large reports", "Large CSV report exports fail with a gateway timeout.")
  ];
  const clusters = clusterCustomerIssues(issues);
  assert.equal(clusters.length, 1);
  assert.ok(clusters[0].sharedTerms.includes("export"));
  assert.match(clusters[0].clusterExplanation, /shared at least/u);
});

test("explicit statements that a ticket is separate do not create a cluster", () => {
  const issues = [
    makeIssue("CUST-1", "Login verification code expires", "The login verification code arrives after its validity period."),
    makeIssue("CUST-2", "Notification preferences revert", "The saved email preference becomes enabled again. This is separate from the delivery delay reported for login verification codes.")
  ];
  const clusters = clusterCustomerIssues(issues);
  assert.equal(clusters.length, 2);
});

test("cluster identifiers are stable when input order changes", () => {
  const issues = [
    makeIssue("CUST-1", "Inventory sync leaves warehouse stock stale", "Warehouse stock remains unchanged after inventory synchronization."),
    makeIssue("CUST-2", "Warehouse stock stays stale after inventory sync", "Inventory synchronization completes before warehouse stock refreshes.")
  ];
  const first = clusterCustomerIssues(issues);
  const second = clusterCustomerIssues([...issues].reverse());
  assert.equal(first[0].id, second[0].id);
});

test("priority information is preserved on clusters", () => {
  const issues = [
    makeIssue("CUST-1", "Payment retries create duplicate charges", "Duplicate authorization after retry.", { priority: "High" }),
    makeIssue("CUST-2", "Duplicate payment authorization after retry", "The same order gets two authorizations.", { priority: "Highest" })
  ];
  const cluster = clusterCustomerIssues(issues)[0];
  assert.equal(cluster.highestPriority, "Highest");
  assert.deepEqual(cluster.priorityCounts, { Highest: 1, High: 1 });
});

test("recorded Jira links are returned as confirmed engineering relationships", () => {
  const customer = [
    makeIssue("CUST-1", "Large export times out", "CSV export fails for large reports.", {
      issueLinks: [{ issueKey: "ENG-1", linkType: "Relates" }]
    }),
    makeIssue("CUST-2", "Large CSV export fails", "CSV report download times out.")
  ];
  const engineering = [
    makeIssue("ENG-1", "Large CSV export timeout", "Large report exports exceed the gateway timeout.")
  ];
  const clusters = clusterCustomerIssues(customer);
  const results = matchEngineeringCoverage(clusters, customer, engineering);
  const confirmed = results.find((cluster) => cluster.coverageStatus === "confirmed");
  assert.ok(confirmed);
  assert.equal(confirmed.confirmedEngineeringLinks[0].issueKey, "ENG-1");
  assert.equal(confirmed.confirmedEngineeringLinks[0].inAnalysedEngineeringIssues, true);
  assert.match(confirmed.coverageExplanation, /not that the problem is resolved/u);
});

test("a possible match without a Jira link stays distinct from confirmed coverage", () => {
  const customer = [
    makeIssue("CUST-1", "Inventory sync leaves warehouse stock stale", "Warehouse stock does not refresh after inventory synchronization."),
    makeIssue("CUST-2", "Warehouse stock remains stale after inventory sync", "Inventory synchronization completes before stock values refresh.")
  ];
  const engineering = [
    makeIssue("ENG-1", "Inventory sync does not refresh stock", "Warehouse stock remains stale after the inventory connector completes.")
  ];
  const clusters = clusterCustomerIssues(customer);
  const results = matchEngineeringCoverage(clusters, customer, engineering);
  assert.equal(results[0].coverageStatus, "possible");
  assert.equal(results[0].possibleEngineeringMatches[0].issueKey, "ENG-1");
  assert.deepEqual(results[0].confirmedEngineeringLinks, []);
  assert.ok(results[0].possibleEngineeringMatches[0].sharedTerms.length >= 2);
});

test("no engineering candidate is reported as uncovered", () => {
  const customer = [
    makeIssue("CUST-1", "Payment retry creates duplicate authorization", "The payment provider records two authorizations for one order."),
    makeIssue("CUST-2", "Duplicate card authorization after checkout retry", "One checkout attempt produces two authorization records.")
  ];
  const engineering = [
    makeIssue("ENG-1", "Update profile avatar cache", "The profile image cache needs invalidation.")
  ];
  const clusters = clusterCustomerIssues(customer);
  const results = matchEngineeringCoverage(clusters, customer, engineering);
  assert.equal(results[0].coverageStatus, "uncovered");
  assert.match(results[0].coverageExplanation, /No matching engineering work found in the analysed data/u);
});

test("a single customer report is not promoted to a possible match", () => {
  const customer = [
    makeIssue("CUST-1", "Invoice PDF download denied", "Delegated billing users cannot download invoice documents.")
  ];
  const engineering = [
    makeIssue("ENG-1", "Invoice PDF download fails for delegated billing users", "The document endpoint rejects delegated billing downloads.")
  ];
  const cluster = clusterCustomerIssues(customer);
  const results = matchEngineeringCoverage(cluster, customer, engineering);
  assert.equal(results[0].coverageStatus, "insufficient_evidence");
  assert.deepEqual(results[0].possibleEngineeringMatches, []);
});

test("developers without relevant resolved history have no evidence", () => {
  const customer = [
    makeIssue("CUST-1", "Payment retry creates duplicate authorization", "Duplicate payment authorization after checkout retry."),
    makeIssue("CUST-2", "Duplicate card authorization after retry", "Payment provider records two authorization attempts.")
  ];
  const clusters = matchEngineeringCoverage(
    clusterCustomerIssues(customer),
    customer,
    []
  );
  const summaries = buildDeveloperSummaries({
    developers: [{ accountId: "dev-1", displayName: "Ravi" }],
    activeWorkIssues: [],
    historicalIssues: [],
    customerIssues: customer,
    clusters,
    asOf: "2026-12-20"
  });
  const recommendations = recommendDevelopers(clusters, summaries);
  assert.equal(recommendations[0].evidenceStatus, "insufficient_evidence");
  assert.equal(recommendations[0].chosenDeveloper, null);
});

test("assignment history credits previous owners, not only the current assignee", () => {
  const customer = [
    makeIssue("CUST-1", "Payment retry creates duplicate authorization", "Duplicate payment authorization after checkout retry."),
    makeIssue("CUST-2", "Duplicate card authorization after retry", "Payment provider records two authorization attempts.")
  ];
  const clusters = matchEngineeringCoverage(
    clusterCustomerIssues(customer),
    customer,
    []
  );
  const historical = [
    makeIssue("ENG-OLD", "Payment retry idempotency", "Prevent duplicate payment authorization after checkout retry.", {
      statusCategoryKey: "done",
      resolution: "Done",
      assignmentHistory: [
        { accountId: "dev-former", assignedAt: "2026-09-01T10:00:00Z" },
        { accountId: "dev-current", assignedAt: "2026-10-01T10:00:00Z" }
      ]
    })
  ];
  const summaries = buildDeveloperSummaries({
    developers: [
      { accountId: "dev-former", displayName: "Former owner" },
      { accountId: "dev-current", displayName: "Current owner" }
    ],
    activeWorkIssues: [],
    historicalIssues: historical,
    customerIssues: customer,
    clusters,
    asOf: "2026-12-20"
  });
  assert.deepEqual(summaries.map((item) => item.relatedResolvedIssueKeys), [
    ["ENG-OLD"],
    ["ENG-OLD"]
  ]);
});

test("equal historical evidence uses assigned workload as a tie-breaker", () => {
  const customer = [
    makeIssue("CUST-1", "Inventory sync leaves warehouse stock stale", "Warehouse quantities stay stale after the inventory connector completes."),
    makeIssue("CUST-2", "Warehouse stock remains stale after inventory sync", "Inventory synchronization completes before stock values refresh.")
  ];
  const clusters = matchEngineeringCoverage(
    clusterCustomerIssues(customer),
    customer,
    []
  );
  const historical = [
    makeIssue("ENG-OLD", "Inventory synchronization leaves warehouse stock stale", "Warehouse quantity views do not refresh after sync.", {
      statusCategoryKey: "done",
      resolution: "Done",
      assignedAccountIds: ["dev-a", "dev-b"]
    })
  ];
  const active = [
    makeIssue("ENG-A1", "Update cache", "", { assigneeAccountId: "dev-a", dueDate: "2026-12-29" }),
    makeIssue("ENG-B1", "Fix query", "", { assigneeAccountId: "dev-b", dueDate: "2026-12-18" }),
    makeIssue("ENG-B2", "Review logs", "", { assigneeAccountId: "dev-b", dueDate: "2026-12-28" })
  ];
  const summaries = buildDeveloperSummaries({
    developers: [
      { accountId: "dev-a", displayName: "Asha" },
      { accountId: "dev-b", displayName: "Ravi" }
    ],
    activeWorkIssues: active,
    historicalIssues: historical,
    customerIssues: customer,
    clusters,
    asOf: "2026-12-20"
  });
  assert.equal(summaries[0].relatedResolvedIssueKeys[0], "ENG-OLD");
  assert.equal(summaries[1].relatedResolvedIssueKeys[0], "ENG-OLD");
  const recommendations = recommendDevelopers(clusters, summaries);
  assert.equal(recommendations[0].chosenDeveloper.accountId, "dev-a");
  assert.equal(recommendations[0].workloadIndicators.openAssignedIssueCount, 1);
  assert.equal(recommendations[0].workloadIndicators.overdueAssignedIssueCount, 0);
});

test("equal evidence and equal workload use a stable account identifier tie-breaker", () => {
  const customer = [
    makeIssue("CUST-1", "Inventory sync leaves warehouse stock stale", "Warehouse quantities stay stale after the inventory connector completes."),
    makeIssue("CUST-2", "Warehouse stock remains stale after inventory sync", "Inventory synchronization completes before stock values refresh.")
  ];
  const clusters = matchEngineeringCoverage(clusterCustomerIssues(customer), customer, []);
  const historical = [
    makeIssue("ENG-OLD", "Inventory synchronization leaves warehouse stock stale", "Warehouse quantity views do not refresh after sync.", {
      statusCategoryKey: "done",
      resolution: "Done",
      assignedAccountIds: ["dev-b", "dev-a"]
    })
  ];
  const summaries = buildDeveloperSummaries({
    developers: [
      { accountId: "dev-b", displayName: "Ravi" },
      { accountId: "dev-a", displayName: "Asha" }
    ],
    activeWorkIssues: [],
    historicalIssues: historical,
    customerIssues: customer,
    clusters,
    asOf: "2026-12-20"
  });
  const recommendations = recommendDevelopers(clusters, summaries);
  assert.equal(recommendations[0].chosenDeveloper.accountId, "dev-a");
});

test("assigned workload counts only unresolved assigned work and uses an explicit as-of date", () => {
  const developers = [
    { accountId: "dev-a", displayName: "Asha" },
    { accountId: "dev-b", displayName: "Ravi" }
  ];
  const activeWorkIssues = [
    makeIssue("ENG-1", "Work one", "", { assigneeAccountId: "dev-a", dueDate: "2026-12-19" }),
    makeIssue("ENG-2", "Work two", "", { assigneeAccountId: "dev-a", dueDate: "2026-12-20" }),
    makeIssue("ENG-3", "Work three", "", { assigneeAccountId: "dev-a", dueDate: null }),
    makeIssue("ENG-4", "Resolved work", "", {
      assigneeAccountId: "dev-a",
      dueDate: "2026-12-01",
      statusCategoryKey: "done",
      resolution: "Done"
    }),
    makeIssue("ENG-5", "Unassigned work", "", { assigneeAccountId: null, dueDate: "2026-12-01" }),
    makeIssue("ENG-6", "Work five", "", { assigneeAccountId: "dev-b", dueDate: "2026-12-21" })
  ];
  const summaries = buildDeveloperSummaries({
    developers,
    activeWorkIssues,
    historicalIssues: [],
    customerIssues: [],
    clusters: [],
    asOf: "2026-12-20"
  });
  assert.equal(summaries[0].openAssignedIssueCount, 3);
  assert.equal(summaries[0].overdueAssignedIssueCount, 1);
  assert.equal(summaries[1].openAssignedIssueCount, 1);
  assert.equal(summaries[1].overdueAssignedIssueCount, 0);
  assert.throws(() => buildDeveloperSummaries({
    developers,
    activeWorkIssues,
    historicalIssues: [],
    customerIssues: [],
    clusters: [],
    asOf: null
  }), TypeError);
  assert.throws(() => buildDeveloperSummaries({
    developers,
    activeWorkIssues,
    historicalIssues: [],
    customerIssues: [],
    clusters: [],
    asOf: "2026-02-31"
  }), TypeError);
  assert.throws(() => clusterCustomerIssues([], { clusterSimilarityThreshold: 2 }), RangeError);
});

test("separate uncovered clusters are distributed across equally supported developers", () => {
  const customer = [
    makeIssue("CUST-P1", "Payment retry creates duplicate authorization", "Payment provider records two authorizations after checkout retry.", { labels: ["payments", "checkout"] }),
    makeIssue("CUST-P2", "Duplicate card authorization after retry", "Checkout retry results in duplicate payment authorization.", { labels: ["payments", "checkout"] }),
    makeIssue("CUST-W1", "Billing webhook repeats after acknowledgement timeout", "Partner receives duplicate billing webhook after slow acknowledgement.", { labels: ["billing", "webhooks"] }),
    makeIssue("CUST-W2", "Duplicate webhook delivery after partner response delay", "Billing event is delivered twice when partner acknowledgement is delayed.", { labels: ["billing", "webhooks"] })
  ];
  const clusters = matchEngineeringCoverage(
    clusterCustomerIssues(customer),
    customer,
    []
  );
  const historical = [
    makeIssue("ENG-PH", "Payment provider retry idempotency", "Prevent duplicate payment authorization after checkout retry.", {
      labels: ["payments", "checkout"],
      statusCategoryKey: "done",
      resolution: "Done",
      assignedAccountIds: ["dev-a", "dev-b"]
    }),
    makeIssue("ENG-WH", "Billing webhook acknowledgement retries", "Prevent duplicate billing webhook delivery after acknowledgement timeout.", {
      labels: ["billing", "webhooks"],
      statusCategoryKey: "done",
      resolution: "Done",
      assignedAccountIds: ["dev-a", "dev-b"]
    })
  ];
  const summaries = buildDeveloperSummaries({
    developers: [
      { accountId: "dev-a", displayName: "Asha" },
      { accountId: "dev-b", displayName: "Ravi" }
    ],
    activeWorkIssues: [],
    historicalIssues: historical,
    customerIssues: customer,
    clusters,
    asOf: "2026-12-20"
  });
  const recommendations = recommendDevelopers(clusters, summaries);
  assert.equal(recommendations.length, 2);
  assert.deepEqual(
    recommendations.map((item) => item.relatedHistoricalIssueKeys),
    [["ENG-WH"], ["ENG-PH"]]
  );
  assert.deepEqual(
    recommendations.map((item) => item.chosenDeveloper.accountId),
    ["dev-a", "dev-b"]
  );
  assert.equal(recommendations[1].workloadIndicators.provisionalAssignmentsInThisRun, 0);
});

function extractAdfText(node) {
  if (!node) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(extractAdfText).join(" ");
  if (typeof node === "object") {
    return [node.text, ...(node.content ?? []).map(extractAdfText)]
      .filter(Boolean)
      .join(" ");
  }
  return "";
}

function normalizeFixtureIssue(raw) {
  const fields = raw.fields ?? {};
  const links = (fields.issuelinks ?? []).map((link) => {
    const linkedIssue = link.inwardIssue ?? link.outwardIssue;
    return linkedIssue?.key
      ? { issueKey: linkedIssue.key, linkType: link.type?.name ?? null }
      : null;
  }).filter(Boolean);

  return {
    key: raw.key,
    summary: fields.summary ?? "",
    description: extractAdfText(fields.description),
    priority: fields.priority?.name ?? null,
    statusCategoryKey: fields.status?.statusCategory?.key ?? null,
    resolution: fields.resolution?.name ?? null,
    assigneeAccountId: fields.assignee?.accountId ?? null,
    dueDate: fields.duedate ?? null,
    issueLinks: links,
    labels: fields.labels ?? []
  };
}

async function loadFixture(name) {
  const path = resolve(here, "../../fixtures", name);
  const content = await readFile(path, "utf8");
  return JSON.parse(content);
}

test("synthetic Jira fixtures preserve labelled recurring clusters and coverage states", async () => {
  const customerRaw = await loadFixture("customer-issues.json");
  const engineeringRaw = await loadFixture("engineering-issues.json");
  const groundTruth = await loadFixture("ground-truth.json");
  const customerIssues = customerRaw.issues.map(normalizeFixtureIssue);
  const engineeringIssues = engineeringRaw.issues.map(normalizeFixtureIssue);

  const clusters = clusterCustomerIssues(customerIssues);
  const recurring = clusters.filter((cluster) => cluster.ticketCount > 1);
  const actualKeys = issueKeys(recurring).sort();
  const expectedKeys = groundTruth.expectedRecurringClusters
    .map((cluster) => [...cluster.customerIssueKeys].sort().join(","))
    .sort();

  assert.deepEqual(actualKeys, expectedKeys);

  const covered = matchEngineeringCoverage(clusters, customerIssues, engineeringIssues);
  for (const expected of groundTruth.expectedRecurringClusters) {
    const cluster = covered.find((item) =>
      item.customerIssueKeys.join(",") === [...expected.customerIssueKeys].sort().join(",")
    );
    assert.ok(cluster, "Missing expected cluster " + expected.id);
    const actualStatus = {
      confirmed: "confirmed",
      possible: "possible",
      no_match: "uncovered"
    }[expected.expectedClassification];

    assert.equal(cluster.coverageStatus, actualStatus);
    assert.deepEqual(
      cluster.confirmedEngineeringLinks.map((item) => item.issueKey),
      expected.expectedConfirmedEngineeringKeys
    );
    assert.deepEqual(
      cluster.possibleEngineeringMatches.map((item) => item.issueKey),
      expected.expectedCandidateEngineeringKeys
    );
  }
});

test("synthetic assignment and workload fixtures return raw evidence only", async () => {
  const customerRaw = await loadFixture("customer-issues.json");
  const engineeringRaw = await loadFixture("engineering-issues.json");
  const historicalRaw = await loadFixture("historical-assignment-context.json");
  const activeRaw = await loadFixture("active-work.json");
  const developersRaw = await loadFixture("developers.json");
  const groundTruth = await loadFixture("ground-truth.json");

  const customerIssues = customerRaw.issues.map(normalizeFixtureIssue);
  const engineeringIssues = engineeringRaw.issues.map(normalizeFixtureIssue);
  const historicalIssues = historicalRaw.issues.map((raw) => {
    const issue = normalizeFixtureIssue(raw);
    const accountId = issue.assigneeAccountId;
    return {
      ...issue,
      assignmentHistory: accountId ? [{ accountId }] : []
    };
  });
  const activeWorkIssues = activeRaw.issues.map(normalizeFixtureIssue);
  const clusters = matchEngineeringCoverage(
    clusterCustomerIssues(customerIssues),
    customerIssues,
    engineeringIssues
  );
  const developerSummaries = buildDeveloperSummaries({
    developers: developersRaw.users.map((user) => ({
      accountId: user.accountId,
      displayName: user.displayName
    })),
    activeWorkIssues,
    historicalIssues,
    customerIssues,
    clusters,
    asOf: groundTruth.workloadAsOf
  });

  const workload = Object.fromEntries(developerSummaries.map((developer) => [
    developer.accountId,
    {
      unresolvedAssigned: developer.openAssignedIssueCount,
      overdueAssigned: developer.overdueAssignedIssueCount
    }
  ]));
  assert.deepEqual(workload, groundTruth.expectedWorkload);

  const recommendations = recommendDevelopers(clusters, developerSummaries);
  const webhookCluster = clusters.find((cluster) =>
    cluster.customerIssueKeys.includes("CUST-113")
  );
  const webhookRecommendation = recommendations.find((item) =>
    item.clusterId === webhookCluster.id
  );
  assert.equal(webhookRecommendation.chosenDeveloper.accountId, "demo-account-asha");
  assert.deepEqual(webhookRecommendation.relatedHistoricalIssueKeys, ["ENG-311"]);

  const paymentCluster = clusters.find((cluster) =>
    cluster.customerIssueKeys.includes("CUST-107")
  );
  const paymentRecommendation = recommendations.find((item) =>
    item.clusterId === paymentCluster.id
  );
  assert.equal(paymentRecommendation.evidenceStatus, "insufficient_evidence");

  for (const developer of developerSummaries) {
    assert.equal("skillScore" in developer, false);
    assert.equal("capacityScore" in developer, false);
    assert.equal("availabilityScore" in developer, false);
  }
});


test("older unresolved engineering issues remain possible coverage candidates", () => {
  const customer = [
    makeIssue("CUST-OLD-1", "Inventory sync leaves warehouse stock stale", "Warehouse stock does not refresh after inventory synchronization."),
    makeIssue("CUST-OLD-2", "Warehouse stock remains stale after inventory sync", "Inventory synchronization completes before stock values refresh.")
  ];
  const olderUnresolvedEngineeringIssue = makeIssue(
    "ENG-OLD-1",
    "Inventory sync does not refresh warehouse stock",
    "Warehouse stock remains stale after the inventory connector completes.",
    {
      createdAt: "2024-01-10T09:00:00.000Z",
      statusCategoryKey: "indeterminate",
      resolution: null
    }
  );
  const clusters = clusterCustomerIssues(customer);
  const results = matchEngineeringCoverage(
    clusters,
    customer,
    [olderUnresolvedEngineeringIssue]
  );

  assert.equal(results[0].coverageStatus, "possible");
  assert.deepEqual(
    results[0].possibleEngineeringMatches.map((item) => item.issueKey),
    ["ENG-OLD-1"]
  );
  assert.deepEqual(results[0].confirmedEngineeringLinks, []);
});

test("confirmed Jira links are never conflated with separate text candidates", () => {
  const customer = [
    makeIssue("CUST-LINK-1", "Inventory sync leaves warehouse stock stale", "Warehouse stock does not refresh after inventory synchronization.", {
      issueLinks: [{ issueKey: "ENG-LINKED", linkType: "relates to" }]
    }),
    makeIssue("CUST-LINK-2", "Warehouse stock remains stale after inventory sync", "Inventory synchronization completes before stock values refresh.")
  ];
  const engineering = [
    makeIssue("ENG-LINKED", "Inventory sync does not refresh warehouse stock", "Warehouse stock remains stale after the inventory connector completes."),
    makeIssue("ENG-TEXT", "Warehouse inventory sync leaves stock stale", "Inventory synchronization does not refresh warehouse stock values.")
  ];

  const results = matchEngineeringCoverage(
    clusterCustomerIssues(customer),
    customer,
    engineering
  );
  const result = results[0];

  assert.equal(result.coverageStatus, "confirmed");
  assert.deepEqual(
    result.confirmedEngineeringLinks.map((item) => item.issueKey),
    ["ENG-LINKED"]
  );
  assert.deepEqual(result.possibleEngineeringMatches, []);
  assert.equal(
    result.confirmedEngineeringLinks.some((item) => item.issueKey === "ENG-TEXT"),
    false
  );
});

test("missing required analysis collections fail closed instead of implying no coverage", () => {
  const customer = [
    makeIssue("CUST-MISSING-1", "Payment retry creates duplicate authorization", "The payment provider records two authorizations for one order."),
    makeIssue("CUST-MISSING-2", "Duplicate card authorization after checkout retry", "One checkout attempt produces two authorization records.")
  ];
  const historical = [
    makeIssue("ENG-HIST-MISSING", "Payment retry idempotency", "Prevent duplicate payment authorization after checkout retry.", {
      statusCategoryKey: "done",
      resolution: "Done",
      assignedAccountIds: ["dev-a"]
    })
  ];

  assert.throws(() => analyzeEngineeringFlow({
    customerIssues: customer,
    historicalIssues: historical,
    activeWorkIssues: [],
    developers: [{ accountId: "dev-a", displayName: "Asha" }],
    asOf: "2026-12-20"
  }), /input\.engineeringIssues must be an array/u);

  assert.throws(() => analyzeEngineeringFlow(null), /input must be an object/u);
  assert.throws(() => analyzeEngineeringFlow({
    customerIssues: customer,
    engineeringIssues: [],
    historicalIssues: [],
    activeWorkIssues: null,
    developers: [],
    asOf: "2026-12-20"
  }), /input\.activeWorkIssues must be an array/u);
});

test("coverage and developer-summary helpers validate all analysis thresholds", () => {
  const customer = [
    makeIssue("CUST-OPTIONS-1", "Inventory sync leaves warehouse stock stale", "Warehouse stock does not refresh after inventory synchronization."),
    makeIssue("CUST-OPTIONS-2", "Warehouse stock remains stale after inventory sync", "Inventory synchronization completes before stock values refresh.")
  ];
  const clusters = clusterCustomerIssues(customer);

  assert.throws(() => matchEngineeringCoverage(
    clusters,
    customer,
    [],
    { coverageSimilarityThreshold: -0.01 }
  ), RangeError);

  assert.throws(() => buildDeveloperSummaries({
    developers: [],
    activeWorkIssues: [],
    historicalIssues: [],
    customerIssues: [],
    clusters: [],
    asOf: "2026-12-20"
  }, { historicalSimilarityThreshold: 1.01 }), RangeError);
});

test("recommendation explanations preserve evidence and workload limits", () => {
  const customer = [
    makeIssue("CUST-EVIDENCE-1", "Payment retry creates duplicate authorization", "Duplicate payment authorization after checkout retry."),
    makeIssue("CUST-EVIDENCE-2", "Duplicate card authorization after retry", "Payment provider records two authorization attempts.")
  ];
  const clusters = matchEngineeringCoverage(
    clusterCustomerIssues(customer),
    customer,
    []
  );
  const historical = [
    makeIssue("ENG-EVIDENCE", "Payment retry idempotency", "Prevent duplicate payment authorization after checkout retry.", {
      statusCategoryKey: "done",
      resolution: "Done",
      assignedAccountIds: ["dev-a"]
    })
  ];
  const summaries = buildDeveloperSummaries({
    developers: [{ accountId: "dev-a", displayName: "Asha" }],
    activeWorkIssues: [
      makeIssue("ENG-ACTIVE", "Unrelated maintenance", "Routine maintenance.", {
        assigneeAccountId: "dev-a"
      })
    ],
    historicalIssues: historical,
    customerIssues: customer,
    clusters,
    asOf: "2026-12-20"
  });
  const recommendation = recommendDevelopers(clusters, summaries)[0];

  assert.equal(recommendation.evidenceStatus, "supported");
  assert.match(recommendation.explanation, /evidence of previous involvement, not proof of expertise/u);
  assert.match(recommendation.explanation, /do not measure availability/u);
  assert.equal(recommendation.workloadIndicators.openAssignedIssueCount, 1);
  assert.equal("expertiseScore" in recommendation, false);
  assert.equal("availabilityScore" in recommendation, false);
});

test("identical normalized inputs produce identical clusters and recommendations", () => {
  const customerIssues = [
    makeIssue("CUST-DETERMINISTIC-1", "Payment retry creates duplicate authorization", "Duplicate payment authorization after checkout retry."),
    makeIssue("CUST-DETERMINISTIC-2", "Duplicate card authorization after retry", "Payment provider records two authorization attempts.")
  ];
  const input = {
    customerIssues,
    engineeringIssues: [],
    historicalIssues: [
      makeIssue("ENG-DETERMINISTIC", "Payment retry idempotency", "Prevent duplicate payment authorization after checkout retry.", {
        statusCategoryKey: "done",
        resolution: "Done",
        assignedAccountIds: ["dev-b", "dev-a"]
      })
    ],
    activeWorkIssues: [
      makeIssue("ENG-WORK-A", "Maintenance task", "Routine maintenance.", { assigneeAccountId: "dev-a" }),
      makeIssue("ENG-WORK-B", "Support task", "Routine support.", { assigneeAccountId: "dev-b" })
    ],
    developers: [
      { accountId: "dev-b", displayName: "Ravi" },
      { accountId: "dev-a", displayName: "Asha" }
    ],
    asOf: "2026-12-20"
  };

  const first = analyzeEngineeringFlow(input);
  const second = analyzeEngineeringFlow(input);

  assert.deepEqual(first.clusters, second.clusters);
  assert.deepEqual(first.recommendations, second.recommendations);
  assert.deepEqual(first.developerSummaries, second.developerSummaries);
});

test("the top-level analysis function returns clusters, evidence and recommendations", () => {
  const customerIssues = [
    makeIssue("CUST-1", "Payment retry creates duplicate authorization", "Duplicate payment authorization after checkout retry."),
    makeIssue("CUST-2", "Duplicate card authorization after retry", "Payment provider records two authorization attempts.")
  ];
  const result = analyzeEngineeringFlow({
    customerIssues,
    engineeringIssues: [],
    historicalIssues: [],
    developers: [{ accountId: "dev-1", displayName: "Asha" }],
    activeWorkIssues: [],
    asOf: "2026-12-20"
  });
  assert.equal(result.clusters.length, 1);
  assert.equal(result.clusters[0].coverageStatus, "uncovered");
  assert.equal(result.recommendations.length, 1);
  assert.equal(result.recommendations[0].evidenceStatus, "insufficient_evidence");
});
