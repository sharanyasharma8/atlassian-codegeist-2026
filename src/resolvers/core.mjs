import { randomUUID } from "node:crypto";

import {
  validateApprovalRequest,
  validateDashboardRequest
} from "../shared/contracts.mjs";

const SNAPSHOT_TTL_MS = 30 * 60 * 1000;

function requireContext(context) {
  const accountId = context?.accountId;
  const cloudId = context?.cloudId;
  if (typeof accountId !== "string" || !accountId ||
      typeof cloudId !== "string" || !cloudId) {
    throw new Error("A signed-in Jira user and site context are required.");
  }
  return { accountId, cloudId };
}

function scopedKey(kind, context, id) {
  return [
    "efo",
    kind,
    encodeURIComponent(context.cloudId),
    encodeURIComponent(context.accountId),
    encodeURIComponent(id)
  ].join(":");
}

function adfDocument(paragraphs) {
  return {
    type: "doc",
    version: 1,
    content: paragraphs.map((value) => ({
      type: "paragraph",
      content: [{ type: "text", text: String(value) }]
    }))
  };
}

function markerForCluster(clusterId) {
  return "efo-" + String(clusterId).toLowerCase().replace(/[^a-z0-9-]+/gu, "-").slice(0, 220);
}

function formatExecutionPack(cluster, snapshot, owner, summary) {
  const developer = snapshot.developerSummaries.find(
    (item) => item.accountId === owner.accountId
  );
  const keys = Array.isArray(cluster.customerIssueKeys) ? cluster.customerIssueKeys : [];
  const terms = Array.isArray(cluster.sharedTerms) ? cluster.sharedTerms : [];
  const historicalKeys = snapshot.recommendations
    .find((item) => item.clusterId === cluster.id)?.relatedHistoricalIssueKeys ?? [];

  return adfDocument([
    summary,
    "Recurring customer problem: " + (cluster.title ?? "Unspecified problem cluster"),
    "Customer issues: " + (keys.length ? keys.join(", ") : "None recorded"),
    "Analysis scope: " + snapshot.scope.customerProjectKeys.join(", ") +
      " → " + snapshot.scope.engineeringProjectKeys.join(", ") +
      " over " + snapshot.scope.lookbackDays + " days.",
    "Cluster evidence: " + (cluster.clusterExplanation ?? cluster.coverageExplanation ?? "No additional explanation was returned."),
    "Shared terms: " + (terms.length ? terms.join(", ") : "None"),
    "Relevant completed engineering issues used as assignment evidence: " +
      (historicalKeys.length ? historicalKeys.join(", ") : "None"),
    "Selected owner: " + owner.displayName + " (" + owner.accountId + ")",
    "Recorded unresolved assigned work at analysis time: " +
      (developer?.openAssignedIssueCount ?? "Not available"),
    "Recorded overdue assigned work at analysis time: " +
      (developer?.overdueAssignedIssueCount ?? "Not available"),
    "Proposed next action: Review the linked customer reports, confirm the failure mode and record the investigation outcome."
  ]);
}

function linkTypeMatches(type, name) {
  const expected = String(name).trim().toLowerCase();
  return [type?.name, type?.inward, type?.outward].some(
    (value) => typeof value === "string" && value.trim().toLowerCase() === expected
  );
}

export function createResolverHandlers({
  adapter,
  analyze,
  store,
  createId = randomUUID,
  now = () => Date.now()
}) {
  if (!adapter || typeof analyze !== "function" || !store ||
      typeof store.get !== "function" || typeof store.set !== "function") {
    throw new TypeError("Adapter, analysis function and key-value store are required.");
  }

  async function getProjectOptions(payload = {}) {
    const query = typeof payload.query === "string" ? payload.query.trim() : "";
    return adapter.listProjects({ query });
  }

  async function getAssignableUsers(payload = {}) {
    if (typeof payload.projectKey !== "string" || !payload.projectKey.trim()) {
      throw new TypeError("projectKey must be a non-empty string.");
    }
    return adapter.listAssignableUsers({
      projectKey: payload.projectKey.trim(),
      query: typeof payload.query === "string" ? payload.query.trim() : ""
    });
  }

  async function getProjectCreationMetadata(payload = {}) {
    if (typeof payload.projectKey !== "string" || !payload.projectKey.trim()) {
      throw new TypeError("projectKey must be a non-empty string.");
    }
    const projectKey = payload.projectKey.trim();
    const [types, links] = await Promise.all([
      adapter.listIssueTypes({ projectKey }),
      adapter.listIssueLinkTypes()
    ]);
    return {
      issueTypes: types.issueTypes,
      linkTypes: links.linkTypes,
      truncated: Boolean(types.truncated),
      warnings: [...(types.warnings ?? [])]
    };
  }

  async function getDashboardData(payload, invocationContext) {
    const scope = validateDashboardRequest(payload);
    const identity = requireContext(invocationContext);
    const source = await adapter.fetchDashboardIssues(scope);
    const result = analyze({
      customerIssues: source.customerIssues,
      engineeringIssues: source.engineeringIssues,
      historicalIssues: source.historicalIssues,
      activeWorkIssues: source.activeWorkIssues,
      developers: source.developers,
      asOf: new Date(now()).toISOString().slice(0, 10)
    });

    const analysisComplete = source.coverage?.analysisComplete === true;
    const clusters = result.clusters.map((cluster) => {
      if (analysisComplete || cluster.coverageStatus !== "uncovered") return cluster;
      return {
        ...cluster,
        coverageStatus: "incomplete",
        coverageExplanation: "No match was found, but Jira retrieval was incomplete. Do not treat this as an uncovered problem."
      };
    });
    const analysisId = createId();
    const generatedAt = new Date(now()).toISOString();
    const recommendations = analysisComplete ? result.recommendations : [];
    const response = {
      analysisId,
      generatedAt,
      scope,
      coverage: source.coverage,
      clusters,
      developerSummaries: result.developerSummaries,
      recommendations
    };
    const snapshot = {
      schemaVersion: 1,
      ...response,
      accountId: identity.accountId,
      cloudId: identity.cloudId,
      expiresAt: now() + SNAPSHOT_TTL_MS
    };
    await store.set(scopedKey("analysis", identity, analysisId), snapshot);
    return response;
  }

  async function approveRecommendations(payload, invocationContext) {
    const request = validateApprovalRequest(payload);
    const identity = requireContext(invocationContext);
    const analysisKey = scopedKey("analysis", identity, request.analysisId);
    const snapshot = await store.get(analysisKey);
    if (!snapshot || snapshot.schemaVersion !== 1) {
      throw new Error("The analysis snapshot was not found. Run the analysis again.");
    }
    if (snapshot.accountId !== identity.accountId || snapshot.cloudId !== identity.cloudId) {
      throw new Error("This analysis belongs to a different Jira user or site.");
    }
    if (snapshot.expiresAt <= now()) {
      throw new Error("The analysis snapshot has expired. Run the analysis again.");
    }
    if (!snapshot.coverage?.analysisComplete) {
      throw new Error("Incomplete analysis cannot be approved for Jira issue creation.");
    }
    if (snapshot.scope.targetProjectKey !== request.targetProjectKey) {
      throw new Error("The target project does not match the analyzed project scope.");
    }

    const [metadata, assignableResult] = await Promise.all([
      getProjectCreationMetadata({ projectKey: request.targetProjectKey }),
      adapter.listAssignableUsers({ projectKey: request.targetProjectKey })
    ]);
    if (metadata.truncated) {
      throw new Error("Jira issue-type metadata is incomplete. Refresh the project metadata before approval.");
    }
    if (!metadata.issueTypes.some((type) => type.id === request.issueTypeId)) {
      throw new Error("The selected issue type is not available for creation in the target project.");
    }
    if (!metadata.linkTypes.some((type) => linkTypeMatches(type, request.linkTypeName))) {
      throw new Error("The selected issue link type is not configured on this Jira site.");
    }

    const clustersById = new Map(snapshot.clusters.map((cluster) => [cluster.id, cluster]));
    const recommendationById = new Map(snapshot.recommendations.map((item) => [item.clusterId, item]));
    const usersById = new Map(assignableResult.users.map((user) => [user.accountId, user]));
    const created = [];
    const failures = [];

    for (const approved of request.approvedClusters) {
      const cluster = clustersById.get(approved.clusterId);
      const recommendation = recommendationById.get(approved.clusterId);
      if (!cluster || cluster.coverageStatus !== "uncovered" ||
          recommendation?.evidenceStatus !== "supported") {
        failures.push({
          clusterId: approved.clusterId,
          stage: "validation",
          code: "cluster_not_approvable",
          message: "Only uncovered clusters with a supported owner recommendation can be approved."
        });
        continue;
      }

      const owner = usersById.get(approved.assigneeAccountId);
      if (!owner || owner.active === false) {
        failures.push({
          clusterId: approved.clusterId,
          stage: "validation",
          code: "assignee_not_assignable",
          message: "The selected owner is not in the current project's assignable-user list."
        });
        continue;
      }

      const operationKey = scopedKey("approval", identity, request.analysisId + ":" + approved.clusterId);
      const previous = await store.get(operationKey);
      let issue = null;
      try {
        issue = await adapter.createEngineeringIssue({
          projectKey: request.targetProjectKey,
          issueTypeId: request.issueTypeId,
          summary: approved.summary,
          description: formatExecutionPack(cluster, snapshot, owner, approved.summary),
          assigneeAccountId: owner.accountId,
          idempotencyMarker: markerForCluster(cluster.id)
        });
      } catch (error) {
        failures.push({
          clusterId: cluster.id,
          stage: "create",
          code: error.code ?? "jira_create_failed",
          message: error.message
        });
        continue;
      }

      const assignment = issue.assignment ?? {
        success: issue.assigneeAccountId === owner.accountId,
        issueKey: issue.key,
        assigneeAccountId: owner.accountId
      };
      if (!assignment.success) {
        failures.push({
          clusterId: cluster.id,
          stage: "assign",
          code: assignment.code ?? "jira_assignment_failed",
          message: assignment.message ?? "The issue was created but assignment did not complete."
        });
      }

      let linkResults = [];
      try {
        linkResults = await adapter.linkCustomerIssues({
          engineeringIssueKey: issue.key,
          customerIssueKeys: cluster.customerIssueKeys,
          linkTypeName: request.linkTypeName
        });
      } catch (error) {
        linkResults = cluster.customerIssueKeys.map((customerIssueKey) => ({
          customerIssueKey,
          success: false,
          code: error.code ?? "jira_link_failed",
          message: error.message
        }));
      }

      const linkedCustomerIssueKeys = linkResults
        .filter((item) => item.success)
        .map((item) => item.customerIssueKey);
      const failedCustomerIssueLinks = linkResults
        .filter((item) => !item.success);
      for (const failure of failedCustomerIssueLinks) {
        failures.push({
          clusterId: cluster.id,
          stage: "link",
          code: failure.code ?? "jira_link_failed",
          message: failure.message ?? ("Could not link " + failure.customerIssueKey + "."),
          customerIssueKey: failure.customerIssueKey
        });
      }

      const result = {
        clusterId: cluster.id,
        issueKey: issue.key,
        issueUrl: issue.issueUrl,
        assigneeAccountId: owner.accountId,
        assignment,
        linkedCustomerIssueKeys,
        failedCustomerIssueLinks
      };
      created.push(result);
      await store.set(operationKey, {
        schemaVersion: 1,
        ...result,
        idempotencyMarker: issue.idempotencyMarker ?? markerForCluster(cluster.id),
        updatedAt: new Date(now()).toISOString(),
        priorAttempt: Boolean(previous)
      });
    }

    return { created, failures };
  }

  return {
    getProjectOptions,
    getAssignableUsers,
    getProjectCreationMetadata,
    getDashboardData,
    approveRecommendations
  };
}
