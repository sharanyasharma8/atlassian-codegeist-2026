import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { analyzeEngineeringFlow } from "../src/engine/index.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const fixturePath = (name) => resolve(here, "../fixtures", name);
const load = async (name) => JSON.parse(await readFile(fixturePath(name), "utf8"));

test("customer and engineering fixtures use unique issue keys", async () => {
  const customer = await load("customer-issues.json");
  const engineering = await load("engineering-issues.json");
  const keys = [
    ...customer.issues.map((issue) => issue.key),
    ...engineering.issues.map((issue) => issue.key)
  ];

  assert.equal(new Set(keys).size, keys.length);
  assert.equal(customer.issues.length, 16);
  assert.equal(engineering.issues.length, 6);
});

test("confirmed fixture relationships point to an engineering issue", async () => {
  const customer = await load("customer-issues.json");
  const engineering = await load("engineering-issues.json");
  const groundTruth = await load("ground-truth.json");
  const engineeringKeys = new Set(engineering.issues.map((issue) => issue.key));
  const linkedPairs = [];

  for (const issue of customer.issues) {
    for (const link of issue.fields.issuelinks ?? []) {
      const linkedIssue = link.inwardIssue ?? link.outwardIssue;
      if (linkedIssue?.key) {
        linkedPairs.push({ customerKey: issue.key, engineeringKey: linkedIssue.key });
      }
    }
  }

  for (const pair of linkedPairs) {
    assert.ok(engineeringKeys.has(pair.engineeringKey), `Unknown engineering issue: ${pair.engineeringKey}`);
  }

  for (const cluster of groundTruth.expectedRecurringClusters) {
    if (cluster.expectedClassification !== "confirmed") continue;
    assert.ok(cluster.expectedConfirmedEngineeringKeys.length > 0);
    for (const key of cluster.expectedConfirmedEngineeringKeys) {
      assert.ok(
        linkedPairs.some((pair) => cluster.customerIssueKeys.includes(pair.customerKey) && pair.engineeringKey === key),
        `Missing confirmed relationship for ${cluster.id}: ${key}`
      );
    }
  }
});

test("possible matches are not stored as confirmed Jira relationships", async () => {
  const customer = await load("customer-issues.json");
  const engineering = await load("engineering-issues.json");
  const groundTruth = await load("ground-truth.json");
  const customerByKey = new Map(customer.issues.map((issue) => [issue.key, issue]));
  const engineeringKeys = new Set(engineering.issues.map((issue) => issue.key));

  for (const cluster of groundTruth.expectedRecurringClusters) {
    if (cluster.expectedClassification !== "possible") continue;

    assert.ok(cluster.expectedCandidateEngineeringKeys.length > 0);
    for (const key of cluster.expectedCandidateEngineeringKeys) {
      assert.ok(engineeringKeys.has(key), `Missing possible candidate: ${key}`);
    }

    for (const customerKey of cluster.customerIssueKeys) {
      const links = customerByKey.get(customerKey)?.fields.issuelinks ?? [];
      const linkedKeys = links.flatMap((link) => [
        link.inwardIssue?.key,
        link.outwardIssue?.key
      ]).filter(Boolean);

      assert.equal(
        linkedKeys.some((key) => cluster.expectedCandidateEngineeringKeys.includes(key)),
        false,
        `Possible match was accidentally encoded as a confirmed link for ${customerKey}`
      );
    }
  }
});

test("no-match labels are scoped to the current engineering candidate set", async () => {
  const engineering = await load("engineering-issues.json");
  const groundTruth = await load("ground-truth.json");
  const currentKeys = new Set(engineering.issues.map((issue) => issue.key));
  const historical = await load("historical-assignment-context.json");
  const historicalKeys = new Set(historical.issues.map((issue) => issue.key));

  for (const cluster of groundTruth.expectedRecurringClusters) {
    if (cluster.expectedClassification !== "no_match") continue;
    assert.equal(cluster.expectedCandidateEngineeringKeys.length, 0);
    for (const key of cluster.expectedConfirmedEngineeringKeys) {
      assert.equal(currentKeys.has(key), false);
    }
  }

  assert.ok([...historicalKeys].length > 0);
  assert.ok([...historicalKeys].every((key) => !currentKeys.has(key)));
  assert.match(groundTruth.candidateWindowNote, /outside the 90-day engineering match candidate set/);
});

test("every recurring cluster contains multiple known customer issues", async () => {
  const customer = await load("customer-issues.json");
  const groundTruth = await load("ground-truth.json");
  const customerKeys = new Set(customer.issues.map((issue) => issue.key));
  const assignedKeys = [];

  for (const cluster of groundTruth.expectedRecurringClusters) {
    assert.ok(cluster.customerIssueKeys.length >= 2, `${cluster.id} is not recurring`);
    for (const key of cluster.customerIssueKeys) {
      assert.ok(customerKeys.has(key), `Unknown customer issue: ${key}`);
      assignedKeys.push(key);
    }
  }

  assert.equal(new Set(assignedKeys).size, assignedKeys.length);
});

test("ambiguous and unrelated controls remain outside the labelled recurring clusters", async () => {
  const groundTruth = await load("ground-truth.json");
  const clustered = new Set(
    groundTruth.expectedRecurringClusters.flatMap((cluster) => cluster.customerIssueKeys)
  );

  assert.ok(groundTruth.singletonAndAmbiguousIssues.length >= 2);
  for (const item of groundTruth.singletonAndAmbiguousIssues) {
    assert.equal(clustered.has(item.issueKey), false);
  }
  assert.ok(groundTruth.ambiguousCases.length >= 2);

  assert.ok(groundTruth.unrelatedControls.length >= 2);
  for (const item of groundTruth.unrelatedControls) {
    assert.equal(clustered.has(item.issueKey), false);
  }
});

test("historical assignment events reference known synthetic developers", async () => {
  const developers = await load("developers.json");
  const histories = await load("engineering-changelogs.json");
  const accountIds = new Set(developers.users.map((developer) => developer.accountId));

  for (const [issueKey, history] of Object.entries(histories)) {
    assert.equal(history.issueKey, issueKey);
    for (const entry of history.values) {
      for (const item of entry.items) {
        if (item.field !== "assignee") continue;
        for (const accountId of [item.from, item.to].filter(Boolean)) {
          assert.ok(accountIds.has(accountId), `Unknown assignee ${accountId} in ${issueKey}`);
        }
      }
    }
  }
});

test("active assigned-work counts match the labelled as-of date", async () => {
  const activeWork = await load("active-work.json");
  const groundTruth = await load("ground-truth.json");
  const asOf = groundTruth.workloadAsOf;
  const actual = {};

  for (const issue of activeWork.issues) {
    const fields = issue.fields;
    if (fields.resolution) continue;
    if (fields.status?.statusCategory?.key === "done") continue;
    const accountId = fields.assignee?.accountId;
    if (!accountId) continue;

    actual[accountId] ??= { unresolvedAssigned: 0, overdueAssigned: 0 };
    actual[accountId].unresolvedAssigned += 1;

    if (fields.duedate && fields.duedate < asOf) {
      actual[accountId].overdueAssigned += 1;
    }
  }

  assert.deepEqual(actual, groundTruth.expectedWorkload);
});

test("synthetic descriptions use Jira document format", async () => {
  const customer = await load("customer-issues.json");
  const engineering = await load("engineering-issues.json");
  const allIssues = [...customer.issues, ...engineering.issues];

  for (const issue of allIssues) {
    const description = issue.fields.description;
    assert.equal(description.type, "doc", `${issue.key} description is not ADF`);
    assert.equal(description.version, 1);
    assert.ok(Array.isArray(description.content));
  }
});


test("assignment transitions preserve both previous and new assignees", async () => {
  const histories = await load("engineering-changelogs.json");
  const extractAssignedAccounts = (history) => {
    const events = [];
    for (const entry of history.values) {
      for (const item of entry.items) {
        if (item.field !== "assignee") continue;
        for (const accountId of [item.from, item.to].filter(Boolean)) {
          events.push({ accountId, assignedAt: entry.created });
        }
      }
    }
    return events;
  };

  const exportAssignments = extractAssignedAccounts(histories["ENG-201"]);
  const accountIds = new Set(exportAssignments.map((event) => event.accountId));

  assert.ok(accountIds.has("demo-account-asha"));
  assert.ok(accountIds.has("demo-account-ravi"));
  assert.ok(exportAssignments.every((event) => event.assignedAt));
});

test("ground-truth labels are separate from analysis input", async () => {
  const customer = await load("customer-issues.json");
  const engineering = await load("engineering-issues.json");
  const issues = [...customer.issues, ...engineering.issues];

  for (const issue of issues) {
    assert.equal("expectedClassification" in issue, false);
    assert.equal("expectedCandidateEngineeringKeys" in issue, false);
    assert.equal("expectedConfirmedEngineeringKeys" in issue, false);
  }
});


function extractFixtureDescription(node) {
  if (!node) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(extractFixtureDescription).join(" ");
  if (typeof node === "object") {
    return [node.text, ...(node.content ?? []).map(extractFixtureDescription)]
      .filter(Boolean)
      .join(" ");
  }
  return "";
}

function normalizeAnalysisFixtureIssue(raw, engineeringProjectKeys = new Set()) {
  const fields = raw.fields ?? {};
  const issueLinks = (fields.issuelinks ?? []).flatMap((link) => {
    const linkedIssue = link.inwardIssue ?? link.outwardIssue;
    const linkedKey = linkedIssue?.key;
    const linkedProjectKey = linkedIssue?.fields?.project?.key ??
      (typeof linkedKey === "string" ? linkedKey.slice(0, linkedKey.lastIndexOf("-")) : null);
    if (!linkedKey || !engineeringProjectKeys.has(linkedProjectKey)) return [];
    return [{
      issueKey: linkedKey,
      linkType: link.type?.name ?? link.type?.outward ?? link.type?.inward ?? null
    }];
  });

  return {
    key: raw.key,
    summary: fields.summary ?? "",
    description: extractFixtureDescription(fields.description),
    priority: fields.priority?.name ?? null,
    statusCategoryKey: fields.status?.statusCategory?.key ?? "indeterminate",
    resolution: fields.resolution?.name ?? null,
    assigneeAccountId: fields.assignee?.accountId ?? null,
    dueDate: fields.duedate ?? null,
    issueLinks,
    labels: fields.labels ?? [],
    assignedAccountIds: [],
    assignmentHistory: []
  };
}

test("fixture analysis matches independent ground truth through the application entry point", async () => {
  const customerRaw = await load("customer-issues.json");
  const engineeringRaw = await load("engineering-issues.json");
  const historicalRaw = await load("historical-assignment-context.json");
  const assignmentHistoryRaw = await load("engineering-changelogs.json");
  const activeWorkRaw = await load("active-work.json");
  const developersRaw = await load("developers.json");
  const groundTruth = await load("ground-truth.json");

  const engineeringProjectKeys = new Set(
    engineeringRaw.issues.map((issue) => issue.key.split("-")[0])
  );
  const customerIssues = customerRaw.issues.map((issue) =>
    normalizeAnalysisFixtureIssue(issue, engineeringProjectKeys)
  );
  const engineeringIssues = engineeringRaw.issues.map((issue) =>
    normalizeAnalysisFixtureIssue(issue, engineeringProjectKeys)
  );
  const historicalIssues = historicalRaw.issues.map((raw) => {
    const issue = normalizeAnalysisFixtureIssue(raw, engineeringProjectKeys);
    const history = assignmentHistoryRaw[raw.key];
    const assignmentHistory = (history?.values ?? []).flatMap((entry) =>
      (entry.items ?? [])
        .filter((item) => item.field === "assignee")
        .flatMap((item) =>
          [item.from, item.to]
            .filter((accountId) => typeof accountId === "string" && accountId)
            .map((accountId) => ({ accountId, assignedAt: entry.created }))
        )
    );
    return {
      ...issue,
      assignmentHistory,
      assignedAccountIds: [...new Set(assignmentHistory.map((item) => item.accountId))]
    };
  });
  const activeWorkIssues = activeWorkRaw.issues.map((issue) =>
    normalizeAnalysisFixtureIssue(issue, engineeringProjectKeys)
  );
  const developers = developersRaw.users.map(({ accountId, displayName }) => ({
    accountId,
    displayName
  }));

  // Ground-truth labels stay outside the analysis input.
  const analysis = analyzeEngineeringFlow({
    customerIssues,
    engineeringIssues,
    historicalIssues,
    activeWorkIssues,
    developers,
    asOf: groundTruth.analysisAsOf
  });

  const recurring = analysis.clusters.filter((cluster) => cluster.ticketCount > 1);
  const issueSet = (keys) => [...keys].sort().join(",");
  assert.deepEqual(
    recurring.map((cluster) => issueSet(cluster.customerIssueKeys)).sort(),
    groundTruth.expectedRecurringClusters
      .map((cluster) => issueSet(cluster.customerIssueKeys))
      .sort()
  );

  const statusByClassification = {
    confirmed: "confirmed",
    possible: "possible",
    no_match: "uncovered"
  };
  for (const expected of groundTruth.expectedRecurringClusters) {
    const cluster = recurring.find((item) =>
      issueSet(item.customerIssueKeys) === issueSet(expected.customerIssueKeys)
    );
    assert.ok(cluster, "Missing expected recurring cluster " + expected.id);
    assert.equal(cluster.coverageStatus, statusByClassification[expected.expectedClassification]);
    assert.deepEqual(
      cluster.confirmedEngineeringLinks.map((item) => item.issueKey).sort(),
      [...expected.expectedConfirmedEngineeringKeys].sort(),
      expected.id + " confirmed links"
    );
    assert.deepEqual(
      cluster.possibleEngineeringMatches.map((item) => item.issueKey).sort(),
      [...expected.expectedCandidateEngineeringKeys].sort(),
      expected.id + " possible candidates"
    );
  }

  const controlIssueKeys = new Set([
    ...groundTruth.singletonAndAmbiguousIssues.map((item) => item.issueKey),
    ...groundTruth.unrelatedControls.map((item) => item.issueKey),
    ...groundTruth.ambiguousCases.map((item) => item.customerKey)
  ]);
  for (const issueKey of controlIssueKeys) {
    const cluster = analysis.clusters.find((item) => item.customerIssueKeys.includes(issueKey));
    assert.ok(cluster, "Missing control issue " + issueKey);
    assert.deepEqual(cluster.customerIssueKeys, [issueKey], issueKey + " must remain a singleton");
    assert.equal(cluster.coverageStatus, "insufficient_evidence", issueKey + " coverage");
    assert.deepEqual(cluster.confirmedEngineeringLinks, []);
    assert.deepEqual(cluster.possibleEngineeringMatches, []);
    assert.equal(
      analysis.recommendations.some((item) => item.clusterId === cluster.id),
      false,
      issueKey + " must not receive an owner recommendation"
    );
  }

  const currentCoverageKeys = new Set(analysis.clusters.flatMap((cluster) => [
    ...cluster.confirmedEngineeringLinks.map((item) => item.issueKey),
    ...cluster.possibleEngineeringMatches.map((item) => item.issueKey)
  ]));
  for (const historicalKey of historicalRaw.issues.map((issue) => issue.key)) {
    assert.equal(currentCoverageKeys.has(historicalKey), false, historicalKey + " is historical context, not current coverage");
  }
  assert.ok(analysis.clusters.every((cluster) =>
    !cluster.confirmedEngineeringLinks.some((item) => ["ENG-310", "ENG-311"].includes(item.issueKey)) &&
    !cluster.possibleEngineeringMatches.some((item) => ["ENG-310", "ENG-311"].includes(item.issueKey))
  ));

  const webhookCluster = recurring.find((cluster) =>
    cluster.customerIssueKeys.includes("CUST-113")
  );
  const webhookRecommendation = analysis.recommendations.find((item) =>
    item.clusterId === webhookCluster.id
  );
  assert.deepEqual(webhookRecommendation?.relatedHistoricalIssueKeys, ["ENG-311"]);

  const expectedRecommendationClusterIds = recurring
    .filter((cluster) => cluster.coverageStatus === "uncovered")
    .map((cluster) => cluster.id)
    .sort();
  assert.deepEqual(
    analysis.recommendations.map((item) => item.clusterId).sort(),
    expectedRecommendationClusterIds
  );

  const workload = Object.fromEntries(analysis.developerSummaries.map((developer) => [
    developer.accountId,
    {
      unresolvedAssigned: developer.openAssignedIssueCount,
      overdueAssigned: developer.overdueAssignedIssueCount
    }
  ]));
  assert.deepEqual(workload, groundTruth.expectedWorkload);
});
