/**
 * Deterministic analysis for normalized Jira issue data.
 *
 * The engine does not retrieve Jira data and has no Forge or UI dependencies.
 * See README.md in this directory for the normalized input contract.
 */

const STOP_WORDS = new Set([
  "a", "about", "above", "after", "again", "against", "all", "am", "an", "and",
  "any", "are", "as", "at", "be", "because", "been", "before", "being", "below",
  "between", "both", "but", "by", "can", "cannot", "could", "did", "do", "does",
  "doing", "down", "during", "each", "few", "for", "from", "further", "had",
  "has", "have", "having", "he", "her", "here", "hers", "him", "his", "how",
  "i", "if", "in", "into", "is", "it", "its", "itself", "just", "me", "more",
  "most", "my", "myself", "no", "nor", "not", "of", "off", "on", "once", "only",
  "or", "other", "our", "ours", "ourselves", "out", "over", "own", "same", "she",
  "should", "so", "some", "such", "than", "that", "the", "their", "theirs",
  "them", "themselves", "then", "there", "these", "they", "this", "those",
  "through", "to", "too", "under", "until", "up", "very", "was", "we", "were",
  "what", "when", "where", "which", "while", "who", "whom", "why", "will",
  "with", "would", "you", "your", "yours", "yourself", "yourselves",
  "customer", "customers", "issue", "issues", "user", "users"
]);

const PRIORITY_ORDER = new Map([
  ["highest", 5],
  ["blocker", 5],
  ["critical", 5],
  ["high", 4],
  ["major", 3],
  ["medium", 3],
  ["normal", 3],
  ["low", 2],
  ["minor", 2],
  ["lowest", 1],
  ["trivial", 1]
]);

const DEFAULTS = Object.freeze({
  clusterSimilarityThreshold: 0.055,
  coverageSimilarityThreshold: 0.18,
  historicalSimilarityThreshold: 0.09,
  minimumSharedTerms: 2,
  maximumExplanationTerms: 8
});

function resolveOptions(suppliedOptions = {}) {
  if (!suppliedOptions || typeof suppliedOptions !== "object" || Array.isArray(suppliedOptions)) {
    throw new TypeError("Analysis options must be an object.");
  }

  const options = { ...DEFAULTS, ...suppliedOptions };
  for (const name of [
    "clusterSimilarityThreshold",
    "coverageSimilarityThreshold",
    "historicalSimilarityThreshold"
  ]) {
    const value = options[name];
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError(name + " must be a finite number between 0 and 1.");
    }
  }

  if (!Number.isInteger(options.minimumSharedTerms) || options.minimumSharedTerms < 1) {
    throw new RangeError("minimumSharedTerms must be a positive integer.");
  }
  if (!Number.isInteger(options.maximumExplanationTerms) || options.maximumExplanationTerms < 1) {
    throw new RangeError("maximumExplanationTerms must be a positive integer.");
  }

  return options;
}

function uniqueSorted(values) {
  return [...new Set(values.filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b)));
}

function assertUniqueIssueKeys(issues, label) {
  if (!Array.isArray(issues)) {
    throw new TypeError(label + " must be an array.");
  }

  const seen = new Set();
  for (const issue of issues) {
    if (!issue || typeof issue.key !== "string" || !issue.key.trim()) {
      throw new TypeError(label + " contains an issue without a key.");
    }
    if (seen.has(issue.key)) {
      throw new Error(label + " contains duplicate issue key " + issue.key + ".");
    }
    seen.add(issue.key);
  }
}

function stripExplicitContrast(text) {
  return text
    .replace(/\b(?:this|that) is separate from[^.!?]*[.!?]?/giu, " ")
    .replace(/\b(?:this|that) is unrelated to[^.!?]*[.!?]?/giu, " ")
    .replace(/\bnot related to[^.!?]*[.!?]?/giu, " ")
    .replace(/\bnot the same as[^.!?]*[.!?]?/giu, " ");
}

export function normalizeText(value) {
  if (typeof value !== "string") return "";

  return stripExplicitContrast(value)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/https?:\/\/\S+/gu, " ")
    .replace(/<[^>]*>/gu, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
}

export function tokenize(value, stopWords = STOP_WORDS) {
  const normalized = normalizeText(value);
  if (!normalized) return [];

  return normalized
    .split(" ")
    .filter((token) => token.length >= 2)
    .filter((token) => !/^\d+$/u.test(token))
    .filter((token) => !stopWords.has(token));
}

function issueText(issue) {
  const summary = typeof issue.summary === "string" ? issue.summary : "";
  const description = typeof issue.description === "string" ? issue.description : "";
  return summary + " " + summary + " " + description;
}

function createTfidfModel(issues) {
  const documents = issues.map((issue) => ({
    key: issue.key,
    tokens: tokenize(issueText(issue))
  }));

  const documentFrequency = new Map();
  for (const document of documents) {
    for (const token of new Set(document.tokens)) {
      documentFrequency.set(token, (documentFrequency.get(token) ?? 0) + 1);
    }
  }

  const documentCount = documents.length;
  const inverseDocumentFrequency = new Map();
  for (const [token, frequency] of documentFrequency) {
    inverseDocumentFrequency.set(
      token,
      Math.log((1 + documentCount) / (1 + frequency)) + 1
    );
  }

  const vectors = new Map();
  const tokenSets = new Map();

  for (const document of documents) {
    const counts = new Map();
    for (const token of document.tokens) {
      counts.set(token, (counts.get(token) ?? 0) + 1);
    }

    let magnitudeSquared = 0;
    for (const [token, count] of counts) {
      const weight = count * inverseDocumentFrequency.get(token);
      counts.set(token, weight);
      magnitudeSquared += weight * weight;
    }

    const magnitude = Math.sqrt(magnitudeSquared);
    if (magnitude > 0) {
      for (const [token, weight] of counts) {
        counts.set(token, weight / magnitude);
      }
    }

    vectors.set(document.key, counts);
    tokenSets.set(document.key, new Set(document.tokens));
  }

  return { vectors, tokenSets, inverseDocumentFrequency };
}

export function cosineSimilarity(vectorA, vectorB) {
  if (!(vectorA instanceof Map) || !(vectorB instanceof Map)) {
    throw new TypeError("cosineSimilarity expects two Map vectors.");
  }

  if (vectorA.size === 0 || vectorB.size === 0) return 0;

  let dotProduct = 0;
  const [smaller, larger] = vectorA.size <= vectorB.size
    ? [vectorA, vectorB]
    : [vectorB, vectorA];

  for (const [token, weight] of smaller) {
    dotProduct += weight * (larger.get(token) ?? 0);
  }

  return Number.isFinite(dotProduct) ? Math.max(0, Math.min(1, dotProduct)) : 0;
}

function sharedTokenCount(tokensA, tokensB) {
  let count = 0;
  const [smaller, larger] = tokensA.size <= tokensB.size
    ? [tokensA, tokensB]
    : [tokensB, tokensA];

  for (const token of smaller) {
    if (larger.has(token)) count += 1;
  }
  return count;
}

function normalizedLabels(issue) {
  return new Set(
    (Array.isArray(issue.labels) ? issue.labels : [])
      .map((label) => normalizeText(label))
      .filter(Boolean)
  );
}

function labelsCompatible(issueA, issueB, similarity, singleLabelThreshold = 0.25) {
  const labelsA = normalizedLabels(issueA);
  const labelsB = normalizedLabels(issueB);

  if (labelsA.size === 0 || labelsB.size === 0) return true;

  const commonLabels = sharedTokenCount(labelsA, labelsB);
  return commonLabels >= 2 || (commonLabels === 1 && similarity >= singleLabelThreshold);
}

function stableHash(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function issuePriority(issue) {
  if (typeof issue.priority === "string") return issue.priority;
  return issue.priority?.name ?? null;
}

function priorityRank(priority) {
  return PRIORITY_ORDER.get(String(priority ?? "").toLowerCase()) ?? 0;
}

function getClusterSignature(cluster) {
  return cluster.map((issue) => issue.key).sort().join("|");
}

function buildCluster(issues, model, options) {
  const sortedIssues = [...issues].sort((a, b) => a.key.localeCompare(b.key));
  const issueKeys = sortedIssues.map((issue) => issue.key);
  const signature = issueKeys.join("|");
  const priorityCounts = {};

  for (const issue of sortedIssues) {
    const priority = issuePriority(issue);
    if (priority) priorityCounts[priority] = (priorityCounts[priority] ?? 0) + 1;
  }

  const priorities = Object.keys(priorityCounts).sort(
    (a, b) => priorityRank(b) - priorityRank(a) || a.localeCompare(b)
  );

  const termCounts = new Map();
  for (const issue of sortedIssues) {
    for (const token of model.tokenSets.get(issue.key) ?? []) {
      termCounts.set(token, (termCounts.get(token) ?? 0) + 1);
    }
  }

  const sharedTerms = [...termCounts.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => {
      const idfA = model.inverseDocumentFrequency.get(a[0]) ?? 0;
      const idfB = model.inverseDocumentFrequency.get(b[0]) ?? 0;
      return idfB - idfA || a[0].localeCompare(b[0]);
    })
    .slice(0, options.maximumExplanationTerms)
    .map(([token]) => token);

  let representative = sortedIssues[0];
  let minimumSimilarity = 1;
  let averageSimilarity = 1;

  if (sortedIssues.length > 1) {
    let bestAverage = -1;
    const pairScores = [];

    for (let i = 0; i < sortedIssues.length; i += 1) {
      for (let j = i + 1; j < sortedIssues.length; j += 1) {
        pairScores.push(cosineSimilarity(
          model.vectors.get(sortedIssues[i].key),
          model.vectors.get(sortedIssues[j].key)
        ));
      }
    }

    minimumSimilarity = Math.min(...pairScores);
    averageSimilarity = pairScores.reduce((sum, score) => sum + score, 0) / pairScores.length;

    for (const candidate of sortedIssues) {
      const similarities = sortedIssues
        .filter((issue) => issue.key !== candidate.key)
        .map((issue) => cosineSimilarity(
          model.vectors.get(candidate.key),
          model.vectors.get(issue.key)
        ));
      const candidateAverage = similarities.reduce((sum, score) => sum + score, 0) / similarities.length;

      if (
        candidateAverage > bestAverage ||
        (candidateAverage === bestAverage && candidate.key < representative.key)
      ) {
        bestAverage = candidateAverage;
        representative = candidate;
      }
    }
  }

  const title = typeof representative.summary === "string" && representative.summary.trim()
    ? representative.summary.trim()
    : "Customer problem " + issueKeys[0];

  const clusterExplanation = sortedIssues.length === 1
    ? "Only one customer issue is present. There is not enough recurring evidence to explain a grouping."
    : "These issues were grouped because every issue pair met the similarity threshold and shared at least " +
      options.minimumSharedTerms + " informative terms. Shared terms include: " + sharedTerms.join(", ") + ".";

  return {
    id: "cluster-" + stableHash(signature),
    title,
    customerIssueKeys: issueKeys,
    ticketCount: sortedIssues.length,
    priorities,
    priorityCounts,
    highestPriority: priorities[0] ?? null,
    sharedTerms,
    minimumPairwiseSimilarity: Number(minimumSimilarity.toFixed(4)),
    averagePairwiseSimilarity: Number(averageSimilarity.toFixed(4)),
    clusterExplanation
  };
}

export function clusterCustomerIssues(customerIssues, suppliedOptions = {}) {
  assertUniqueIssueKeys(customerIssues, "customerIssues");
  const options = resolveOptions(suppliedOptions);
  if (customerIssues.length === 0) return [];
  const model = createTfidfModel(customerIssues);
  let clusters = customerIssues.map((issue) => [issue]);

  while (true) {
    let bestMerge = null;

    for (let leftIndex = 0; leftIndex < clusters.length; leftIndex += 1) {
      for (let rightIndex = leftIndex + 1; rightIndex < clusters.length; rightIndex += 1) {
        let valid = true;
        const crossScores = [];

        for (const leftIssue of clusters[leftIndex]) {
          for (const rightIssue of clusters[rightIndex]) {
            const similarity = cosineSimilarity(
              model.vectors.get(leftIssue.key),
              model.vectors.get(rightIssue.key)
            );
            const commonTerms = sharedTokenCount(
              model.tokenSets.get(leftIssue.key) ?? new Set(),
              model.tokenSets.get(rightIssue.key) ?? new Set()
            );

            if (
              similarity < options.clusterSimilarityThreshold ||
              commonTerms < options.minimumSharedTerms ||
              !labelsCompatible(leftIssue, rightIssue, similarity)
            ) {
              valid = false;
              break;
            }
            crossScores.push(similarity);
          }
          if (!valid) break;
        }

        if (!valid) continue;

        const score = Math.min(...crossScores);
        const signature = getClusterSignature([
          ...clusters[leftIndex],
          ...clusters[rightIndex]
        ]);

        if (
          !bestMerge ||
          score > bestMerge.score ||
          (score === bestMerge.score && signature < bestMerge.signature)
        ) {
          bestMerge = {
            leftIndex,
            rightIndex,
            score,
            signature
          };
        }
      }
    }

    if (!bestMerge) break;

    clusters[bestMerge.leftIndex] = [
      ...clusters[bestMerge.leftIndex],
      ...clusters[bestMerge.rightIndex]
    ];
    clusters.splice(bestMerge.rightIndex, 1);
  }

  return clusters
    .map((issues) => buildCluster(issues, model, options))
    .sort((a, b) => {
      const priorityDifference = priorityRank(b.highestPriority) - priorityRank(a.highestPriority);
      return priorityDifference ||
        b.ticketCount - a.ticketCount ||
        a.id.localeCompare(b.id);
    });
}

function linkedIssues(issue) {
  if (!Array.isArray(issue.issueLinks)) return [];
  return issue.issueLinks
    .map((link) => typeof link === "string" ? { issueKey: link, linkType: null } : link)
    .filter((link) => typeof link?.issueKey === "string" && link.issueKey);
}

function average(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function clusterRecurringTerms(cluster, model) {
  const counts = new Map();
  for (const issueKey of cluster.customerIssueKeys) {
    for (const token of model.tokenSets.get(issueKey) ?? []) {
      counts.set(token, (counts.get(token) ?? 0) + 1);
    }
  }

  return new Set(
    [...counts.entries()]
      .filter(([, count]) => count >= 2)
      .map(([token]) => token)
  );
}

function clusterAllTerms(cluster, model) {
  const terms = new Set();
  for (const issueKey of cluster.customerIssueKeys) {
    for (const token of model.tokenSets.get(issueKey) ?? []) terms.add(token);
  }
  return terms;
}

export function matchEngineeringCoverage(
  clusters,
  customerIssues,
  engineeringIssues,
  suppliedOptions = {}
) {
  assertUniqueIssueKeys(customerIssues, "customerIssues");
  assertUniqueIssueKeys(engineeringIssues, "engineeringIssues");

  const options = resolveOptions(suppliedOptions);
  if (!Array.isArray(clusters)) throw new TypeError("clusters must be an array.");
  const customerByKey = new Map(customerIssues.map((issue) => [issue.key, issue]));
  const engineeringByKey = new Map(engineeringIssues.map((issue) => [issue.key, issue]));
  const textModel = createTfidfModel([...customerIssues, ...engineeringIssues]);

  return clusters.map((cluster) => {
    const members = cluster.customerIssueKeys
      .map((key) => customerByKey.get(key))
      .filter(Boolean);
    const customerKeys = new Set(members.map((issue) => issue.key));
    const confirmedByKey = new Map();

    for (const issue of members) {
      for (const link of linkedIssues(issue)) {
        if (!confirmedByKey.has(link.issueKey)) {
          confirmedByKey.set(link.issueKey, {
            issueKey: link.issueKey,
            summary: engineeringByKey.get(link.issueKey)?.summary ?? null,
            linkTypes: [],
            customerIssueKeys: []
          });
        }
        const entry = confirmedByKey.get(link.issueKey);
        if (link.linkType && !entry.linkTypes.includes(link.linkType)) {
          entry.linkTypes.push(link.linkType);
        }
        if (!entry.customerIssueKeys.includes(issue.key)) entry.customerIssueKeys.push(issue.key);
      }
    }

    for (const engineeringIssue of engineeringIssues) {
      for (const link of linkedIssues(engineeringIssue)) {
        if (!customerKeys.has(link.issueKey)) continue;

        if (!confirmedByKey.has(engineeringIssue.key)) {
          confirmedByKey.set(engineeringIssue.key, {
            issueKey: engineeringIssue.key,
            summary: engineeringIssue.summary ?? null,
            linkTypes: [],
            customerIssueKeys: []
          });
        }
        const entry = confirmedByKey.get(engineeringIssue.key);
        if (link.linkType && !entry.linkTypes.includes(link.linkType)) {
          entry.linkTypes.push(link.linkType);
        }
        if (!entry.customerIssueKeys.includes(link.issueKey)) {
          entry.customerIssueKeys.push(link.issueKey);
        }
      }
    }

    const confirmedEngineeringLinks = [...confirmedByKey.values()]
      .map((entry) => ({
        ...entry,
        linkTypes: entry.linkTypes.sort(),
        customerIssueKeys: uniqueSorted(entry.customerIssueKeys),
        inAnalysedEngineeringIssues: engineeringByKey.has(entry.issueKey)
      }))
      .sort((a, b) => a.issueKey.localeCompare(b.issueKey));

    if (confirmedEngineeringLinks.length) {
      return {
        ...cluster,
        coverageStatus: "confirmed",
        confirmedEngineeringLinks,
        possibleEngineeringMatches: [],
        coverageExplanation: "A recorded Jira issue link connects this customer problem to engineering work. The link confirms a recorded relationship, not that the problem is resolved."
      };
    }

    if (members.length < 2) {
      return {
        ...cluster,
        coverageStatus: "insufficient_evidence",
        confirmedEngineeringLinks: [],
        possibleEngineeringMatches: [],
        coverageExplanation: "This is a single customer report. Text matching is withheld because there is not enough evidence of a recurring problem."
      };
    }

    const recurringTerms = clusterRecurringTerms(cluster, textModel);
    const possibleEngineeringMatches = [];

    for (const engineeringIssue of engineeringIssues) {
      const candidateVector = textModel.vectors.get(engineeringIssue.key);
      const similarities = members.map((issue) => cosineSimilarity(
        textModel.vectors.get(issue.key),
        candidateVector
      ));
      const averageSimilarity = average(similarities);
      const minimumSimilarity = Math.min(...similarities);
      const sharedTerms = [...recurringTerms]
        .filter((token) => textModel.tokenSets.get(engineeringIssue.key)?.has(token))
        .sort((a, b) => {
          const idfA = textModel.inverseDocumentFrequency.get(a) ?? 0;
          const idfB = textModel.inverseDocumentFrequency.get(b) ?? 0;
          return idfB - idfA || a.localeCompare(b);
        });

      const labelsMatch = members.every((issue) =>
        labelsCompatible(
          issue,
          engineeringIssue,
          cosineSimilarity(
            textModel.vectors.get(issue.key),
            candidateVector
          ),
          options.coverageSimilarityThreshold
        )
      );

      if (
        averageSimilarity < options.coverageSimilarityThreshold ||
        minimumSimilarity < options.coverageSimilarityThreshold ||
        sharedTerms.length < options.minimumSharedTerms ||
        !labelsMatch
      ) {
        continue;
      }

      possibleEngineeringMatches.push({
        issueKey: engineeringIssue.key,
        summary: engineeringIssue.summary ?? "",
        averageSimilarity: Number(averageSimilarity.toFixed(4)),
        minimumSimilarity: Number(minimumSimilarity.toFixed(4)),
        sharedTerms: sharedTerms.slice(0, options.maximumExplanationTerms)
      });
    }

    possibleEngineeringMatches.sort((a, b) =>
      b.averageSimilarity - a.averageSimilarity ||
      b.minimumSimilarity - a.minimumSimilarity ||
      a.issueKey.localeCompare(b.issueKey)
    );

    if (possibleEngineeringMatches.length) {
      return {
        ...cluster,
        coverageStatus: "possible",
        confirmedEngineeringLinks: [],
        possibleEngineeringMatches,
        coverageExplanation: "No Jira link confirms engineering coverage. The listed issues are possible text matches based on shared terms and similarity across the customer reports."
      };
    }

    return {
      ...cluster,
      coverageStatus: "uncovered",
      confirmedEngineeringLinks: [],
      possibleEngineeringMatches: [],
      coverageExplanation: "No matching engineering work found in the analysed data."
    };
  });
}

function isResolved(issue) {
  const category = String(issue.statusCategoryKey ?? "").toLowerCase();
  return Boolean(issue.resolution) || category === "done";
}

function assignedAccountIds(issue) {
  const ids = [];

  if (Array.isArray(issue.assignedAccountIds)) {
    ids.push(...issue.assignedAccountIds);
  }

  if (Array.isArray(issue.assignmentHistory)) {
    for (const event of issue.assignmentHistory) {
      if (event?.accountId) ids.push(event.accountId);
    }
  }

  return uniqueSorted(ids);
}

function validDateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day;
}

function issueAssigneeId(issue) {
  return typeof issue.assigneeAccountId === "string" && issue.assigneeAccountId
    ? issue.assigneeAccountId
    : null;
}

export function buildDeveloperSummaries({
  developers,
  activeWorkIssues,
  historicalIssues,
  customerIssues,
  clusters,
  asOf
}, suppliedOptions = {}) {
  if (!Array.isArray(developers)) throw new TypeError("developers must be an array.");
  assertUniqueIssueKeys(activeWorkIssues ?? [], "activeWorkIssues");
  assertUniqueIssueKeys(historicalIssues ?? [], "historicalIssues");
  assertUniqueIssueKeys(customerIssues ?? [], "customerIssues");

  if (!validDateOnly(asOf)) {
    throw new TypeError("asOf must be a valid YYYY-MM-DD date.");
  }

  const options = resolveOptions(suppliedOptions);
  const developerIds = new Set();

  for (const developer of developers) {
    if (!developer?.accountId || !developer?.displayName) {
      throw new TypeError("Each developer must have an accountId and displayName.");
    }
    if (developerIds.has(developer.accountId)) {
      throw new Error("Duplicate developer accountId " + developer.accountId + ".");
    }
    developerIds.add(developer.accountId);
  }

  const resolvedHistory = (historicalIssues ?? []).filter(isResolved);
  const textModel = createTfidfModel([...customerIssues, ...resolvedHistory]);
  const evidenceByDeveloper = new Map(
    developers.map((developer) => [developer.accountId, new Map()])
  );

  for (const cluster of clusters ?? []) {
    if (cluster.customerIssueKeys.length < 2) continue;

    const members = cluster.customerIssueKeys
      .map((key) => customerIssues.find((issue) => issue.key === key))
      .filter(Boolean);
    if (members.length < 2) continue;

    const clusterTerms = clusterAllTerms(cluster, textModel);

    for (const historicalIssue of resolvedHistory) {
      const historicalVector = textModel.vectors.get(historicalIssue.key);
      const similarities = members.map((issue) => cosineSimilarity(
        textModel.vectors.get(issue.key),
        historicalVector
      ));
      const averageSimilarity = average(similarities);
      const minimumSimilarity = Math.min(...similarities);
      const sharedTerms = [...clusterTerms]
        .filter((token) => textModel.tokenSets.get(historicalIssue.key)?.has(token))
        .sort((a, b) => {
          const idfA = textModel.inverseDocumentFrequency.get(a) ?? 0;
          const idfB = textModel.inverseDocumentFrequency.get(b) ?? 0;
          return idfB - idfA || a.localeCompare(b);
        });

      const labelsMatch = members.every((issue, index) =>
        labelsCompatible(
          issue,
          historicalIssue,
          similarities[index],
          options.historicalSimilarityThreshold
        )
      );

      if (
        averageSimilarity < options.historicalSimilarityThreshold ||
        minimumSimilarity < options.historicalSimilarityThreshold ||
        sharedTerms.length < options.minimumSharedTerms ||
        !labelsMatch
      ) {
        continue;
      }

      const evidence = {
        issueKey: historicalIssue.key,
        averageSimilarity: Number(averageSimilarity.toFixed(4)),
        minimumSimilarity: Number(minimumSimilarity.toFixed(4)),
        sharedTerms: sharedTerms.slice(0, options.maximumExplanationTerms)
      };

      for (const accountId of assignedAccountIds(historicalIssue)) {
        if (!evidenceByDeveloper.has(accountId)) continue;
        const byCluster = evidenceByDeveloper.get(accountId);
        if (!byCluster.has(cluster.id)) byCluster.set(cluster.id, []);
        byCluster.get(cluster.id).push(evidence);
      }
    }
  }

  const workloadByDeveloper = new Map(
    developers.map((developer) => [developer.accountId, {
      openAssignedIssueKeys: [],
      overdueAssignedIssueKeys: []
    }])
  );

  for (const issue of activeWorkIssues ?? []) {
    if (isResolved(issue)) continue;

    const accountId = issueAssigneeId(issue);
    if (!accountId || !workloadByDeveloper.has(accountId)) continue;

    const workload = workloadByDeveloper.get(accountId);
    workload.openAssignedIssueKeys.push(issue.key);

    if (validDateOnly(issue.dueDate) && issue.dueDate < asOf) {
      workload.overdueAssignedIssueKeys.push(issue.key);
    }
  }

  return developers.map((developer) => {
    const evidenceMap = evidenceByDeveloper.get(developer.accountId);
    const relatedByCluster = {};
    const evidenceByCluster = {};
    const allRelatedKeys = [];

    for (const [clusterId, evidence] of evidenceMap) {
      const sortedEvidence = [...evidence].sort((a, b) => a.issueKey.localeCompare(b.issueKey));
      evidenceByCluster[clusterId] = sortedEvidence;
      relatedByCluster[clusterId] = sortedEvidence.map((item) => item.issueKey);
      allRelatedKeys.push(...relatedByCluster[clusterId]);
    }

    const workload = workloadByDeveloper.get(developer.accountId);
    const openAssignedIssueKeys = uniqueSorted(workload.openAssignedIssueKeys);
    const overdueAssignedIssueKeys = uniqueSorted(workload.overdueAssignedIssueKeys);

    return {
      accountId: developer.accountId,
      displayName: developer.displayName,
      relatedResolvedIssueKeys: uniqueSorted(allRelatedKeys),
      relatedResolvedIssueKeysByCluster: relatedByCluster,
      historicalEvidenceByCluster: evidenceByCluster,
      openAssignedIssueCount: openAssignedIssueKeys.length,
      overdueAssignedIssueCount: overdueAssignedIssueKeys.length,
      openAssignedIssueKeys,
      overdueAssignedIssueKeys,
      workloadAsOf: asOf
    };
  });
}

function recommendationOrder(clusterA, clusterB) {
  return priorityRank(clusterB.highestPriority) - priorityRank(clusterA.highestPriority) ||
    clusterB.ticketCount - clusterA.ticketCount ||
    clusterA.id.localeCompare(clusterB.id);
}

export function recommendDevelopers(clusters, developerSummaries) {
  if (!Array.isArray(developerSummaries)) {
    throw new TypeError("developerSummaries must be an array.");
  }

  const workloadAfterAllocation = new Map(
    developerSummaries.map((developer) => [developer.accountId, 0])
  );
  const recommendations = [];
  const uncovered = clusters
    .filter((cluster) => cluster.coverageStatus === "uncovered" && cluster.ticketCount >= 2)
    .sort(recommendationOrder);

  for (const cluster of uncovered) {
    const candidates = developerSummaries
      .map((developer) => {
        const evidence = developer.historicalEvidenceByCluster?.[cluster.id] ?? [];
        return {
          developer,
          evidence,
          evidenceCount: evidence.length,
          averageSimilarity: average(evidence.map((item) => item.averageSimilarity)),
          openAssignedIssueCount: developer.openAssignedIssueCount ?? 0,
          overdueAssignedIssueCount: developer.overdueAssignedIssueCount ?? 0,
          provisionalAssignments: workloadAfterAllocation.get(developer.accountId) ?? 0
        };
      })
      .filter((candidate) => candidate.evidenceCount > 0)
      .sort((a, b) =>
        b.evidenceCount - a.evidenceCount ||
        b.averageSimilarity - a.averageSimilarity ||
        (a.openAssignedIssueCount + a.provisionalAssignments) -
          (b.openAssignedIssueCount + b.provisionalAssignments) ||
        a.overdueAssignedIssueCount - b.overdueAssignedIssueCount ||
        a.developer.accountId.localeCompare(b.developer.accountId)
      );

    if (!candidates.length) {
      recommendations.push({
        clusterId: cluster.id,
        chosenDeveloper: null,
        relatedHistoricalIssueKeys: [],
        evidenceStatus: "insufficient_evidence",
        explanation: "No developer has relevant resolved work in the available assignment history. A supported owner recommendation cannot be made."
      });
      continue;
    }

    const selected = candidates[0];
    const developer = selected.developer;
    const relatedHistoricalIssueKeys = uniqueSorted(
      selected.evidence.map((item) => item.issueKey)
    );
    const openAfterAllocation =
      selected.openAssignedIssueCount + selected.provisionalAssignments;

    workloadAfterAllocation.set(
      developer.accountId,
      selected.provisionalAssignments + 1
    );

    recommendations.push({
      clusterId: cluster.id,
      chosenDeveloper: {
        accountId: developer.accountId,
        displayName: developer.displayName
      },
      relatedHistoricalIssueKeys,
      evidenceStatus: "supported",
      workloadIndicators: {
        openAssignedIssueCount: selected.openAssignedIssueCount,
        overdueAssignedIssueCount: selected.overdueAssignedIssueCount,
        provisionalAssignmentsInThisRun: selected.provisionalAssignments,
        openWorkIncludingEarlierRecommendations: openAfterAllocation
      },
      explanation: developer.displayName + " is recommended because the assignment records show relevant resolved work in " +
        relatedHistoricalIssueKeys.join(", ") + ". They currently have " +
        selected.openAssignedIssueCount + " open assigned issues and " +
        selected.overdueAssignedIssueCount + " overdue assigned issues. Earlier recommendations in this run are used only to help distribute separate problem clusters. Assignment history is evidence of previous involvement, not proof of expertise, and assigned-work counts do not measure availability."
    });
  }

  return recommendations;
}

export function analyzeEngineeringFlow(input, suppliedOptions = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("input must be an object.");
  }

  for (const field of [
    "customerIssues",
    "engineeringIssues",
    "historicalIssues",
    "activeWorkIssues",
    "developers"
  ]) {
    if (!Array.isArray(input[field])) {
      throw new TypeError("input." + field + " must be an array.");
    }
  }
  if (!validDateOnly(input.asOf)) {
    throw new TypeError("input.asOf must be a valid YYYY-MM-DD date.");
  }

  const customerIssues = input.customerIssues;
  const engineeringIssues = input.engineeringIssues;
  const historicalIssues = input.historicalIssues;

  const clusters = clusterCustomerIssues(customerIssues, suppliedOptions);
  const coveredClusters = matchEngineeringCoverage(
    clusters,
    customerIssues,
    engineeringIssues,
    suppliedOptions
  );
  const developerSummaries = buildDeveloperSummaries({
    developers: input.developers,
    activeWorkIssues: input.activeWorkIssues,
    historicalIssues,
    customerIssues,
    clusters: coveredClusters,
    asOf: input.asOf
  }, suppliedOptions);
  const recommendations = recommendDevelopers(coveredClusters, developerSummaries);

  return {
    clusters: coveredClusters,
    developerSummaries,
    recommendations
  };
}
