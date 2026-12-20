import { createHash, randomUUID } from "node:crypto";

import {
  validateApprovalRequest,
  validateDashboardRequest
} from "../shared/contracts.mjs";

const SNAPSHOT_TTL_MS = 30 * 60 * 1000;
const APPROVAL_LEASE_MS = 5 * 60 * 1000;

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

function approvalKey(cloudId, targetProjectKey, clusterId) {
  const reservationScope = JSON.stringify([
    String(cloudId),
    String(targetProjectKey),
    String(clusterId)
  ]);
  const digest = createHash("sha256").update(reservationScope).digest("hex");
  return "efo:approval:" + digest;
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

function developerLabel(developer) {
  if (!developer) return "Not available";
  if (developer.displayName && developer.accountId) {
    return developer.displayName + " (" + developer.accountId + ")";
  }
  return developer.displayName || developer.accountId || "Not available";
}

function formatExecutionPack(cluster, snapshot, recommendation, owner, summary) {
  const selectedDeveloper = snapshot.developerSummaries.find(
    (item) => item.accountId === owner.accountId
  );
  const customerKeys = Array.isArray(cluster.customerIssueKeys) ? cluster.customerIssueKeys : [];
  const terms = Array.isArray(cluster.sharedTerms) ? cluster.sharedTerms : [];
  const historicalKeys = Array.isArray(recommendation.relatedHistoricalIssueKeys)
    ? recommendation.relatedHistoricalIssueKeys
    : [];

  return adfDocument([
    summary,
    "Recurring customer problem: " + (cluster.title ?? "Unspecified problem cluster"),
    "Customer issues: " + (customerKeys.length ? customerKeys.join(", ") : "None recorded"),
    "Analysis scope: " + snapshot.scope.customerProjectKeys.join(", ") +
      " → " + snapshot.scope.engineeringProjectKeys.join(", ") +
      " over " + snapshot.scope.lookbackDays + " days.",
    "Cluster evidence: " + (cluster.clusterExplanation ?? cluster.coverageExplanation ?? "No additional explanation was returned."),
    "Shared terms: " + (terms.length ? terms.join(", ") : "None"),
    "Original recommended developer: " + developerLabel(recommendation.chosenDeveloper),
    "Historical assignment evidence supporting the original recommendation: " +
      (historicalKeys.length ? historicalKeys.join(", ") : "None recorded"),
    "Manager-selected final owner: " + developerLabel(owner),
    "Recorded unresolved assigned work for the manager-selected final owner at analysis time: " +
      (selectedDeveloper?.openAssignedIssueCount ?? "Not available"),
    "Recorded overdue assigned work for the manager-selected final owner at analysis time: " +
      (selectedDeveloper?.overdueAssignedIssueCount ?? "Not available"),
    "Proposed next action: Review the linked customer reports, confirm the failure mode and record the investigation outcome."
  ]);
}

function linkTypeMatches(type, name) {
  const expected = String(name).trim().toLowerCase();
  return [type?.name, type?.inward, type?.outward].some(
    (value) => typeof value === "string" && value.trim().toLowerCase() === expected
  );
}

function operationResult(record, alreadyProcessed = false) {
  const linkResults = Array.isArray(record.links?.results) ? record.links.results : [];
  const linkedCustomerIssueKeys = linkResults
    .filter((item) => item.success)
    .map((item) => item.customerIssueKey);
  const failedCustomerIssueLinks = linkResults
    .filter((item) => !item.success);

  return {
    clusterId: record.clusterId,
    issueKey: record.issueKey,
    issueUrl: record.issueUrl,
    assigneeAccountId: record.intent?.assigneeAccountId,
    creation: record.creation,
    assignment: record.assignment?.result ?? {
      success: false,
      issueKey: record.issueKey,
      assigneeAccountId: record.intent?.assigneeAccountId,
      pending: true
    },
    links: record.links,
    linkedCustomerIssueKeys,
    failedCustomerIssueLinks,
    status: record.status,
    alreadyProcessed
  };
}

function addOperationToResponse(record, response, alreadyProcessed = false) {
  if (record.issueKey) response.created.push(operationResult(record, alreadyProcessed));

  if (record.creation?.status === "failed") {
    response.failures.push({
      clusterId: record.clusterId,
      stage: "create",
      code: record.creation.code ?? "jira_create_failed",
      message: record.creation.message ?? "Jira issue creation did not complete."
    });
  }

  if (record.assignment?.result?.success === false &&
      record.assignment.status !== "in_progress") {
    response.failures.push({
      clusterId: record.clusterId,
      stage: "assign",
      code: record.assignment.result.code ?? "jira_assignment_failed",
      message: record.assignment.result.message ?? "The issue was created but assignment did not complete."
    });
  }

  for (const failure of record.links?.results ?? []) {
    if (!failure.success) {
      response.failures.push({
        clusterId: record.clusterId,
        stage: "link",
        code: failure.code ?? "jira_link_failed",
        message: failure.message ?? ("Could not link " + failure.customerIssueKey + "."),
        customerIssueKey: failure.customerIssueKey
      });
    }
  }

  if (record.status !== "completed") {
    response.pending.push({
      clusterId: record.clusterId,
      status: record.status,
      issueKey: record.issueKey,
      leaseExpiresAt: record.leaseExpiresAt,
      originalAssigneeAccountId: record.intent?.assigneeAccountId,
      note: "This approval is reserved or needs recovery. A retry will resume the saved manager-approved operation."
    });
  }
}

export function createResolverHandlers({
  adapter,
  analyze,
  store,
  createId = randomUUID,
  now = () => Date.now()
}) {
  if (!adapter || typeof analyze !== "function" || !store ||
      typeof store.get !== "function" || typeof store.set !== "function" ||
      typeof store.getApproval !== "function" ||
      typeof store.claimApproval !== "function" ||
      typeof store.updateApproval !== "function") {
    throw new TypeError("Adapter, analysis function and approval-capable key-value store are required.");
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

  async function processApproval(operationKey, claimedRecord, reservationToken) {
    let record = claimedRecord;

    async function persist(patch, leaseExpiresAt = now() + APPROVAL_LEASE_MS) {
      const next = {
        ...record,
        ...patch,
        reservationToken,
        leaseExpiresAt,
        updatedAt: new Date(now()).toISOString()
      };
      const updated = await store.updateApproval(operationKey, reservationToken, next);
      if (!updated) {
        throw new Error("This approval reservation was superseded. The current operation was left unchanged; retry to read its latest state.");
      }
      record = next;
      return record;
    }

    if (!record.issueKey) {
      await persist({
        status: "creating",
        creation: { status: "in_progress", idempotencyMarker: record.intent.idempotencyMarker },
        lastError: undefined
      });

      let issue;
      try {
        issue = await adapter.createEngineeringIssue({
          projectKey: record.intent.projectKey,
          issueTypeId: record.intent.issueTypeId,
          summary: record.intent.summary,
          description: record.intent.description,
          idempotencyMarker: record.intent.idempotencyMarker
        });
        if (!issue?.key) throw new Error("Jira returned no issue key after creation or idempotency-marker lookup.");
      } catch (error) {
        await persist({
          status: "partial",
          creation: {
            status: "failed",
            code: error.code ?? "jira_create_failed",
            message: error.message
          },
          lastError: error.message
        }, now() - 1);
        return record;
      }

      // Save the issue key before assignment or link writes. If this invocation
      // is interrupted later, recovery can continue without creating another issue.
      const issueUrl = typeof issue.issueUrl === "string" && issue.issueUrl.trim()
        ? issue.issueUrl
        : undefined;
      await persist({
        status: "created",
        issueKey: issue.key,
        issueUrl,
        creation: {
          status: "succeeded",
          issueKey: issue.key,
          issueUrl,
          reused: Boolean(issue.reused),
          idempotencyMarker: issue.idempotencyMarker ?? record.intent.idempotencyMarker
        },
        assignment: record.assignment ?? { status: "pending" },
        links: record.links ?? { status: "pending", results: [] },
        lastError: undefined
      });
    }

    if (record.assignment?.result?.success !== true) {
      await persist({
        status: "assigning",
        assignment: {
          status: "in_progress",
          assigneeAccountId: record.intent.assigneeAccountId
        }
      });

      let assignment;
      try {
        assignment = await adapter.assignIssue({
          issueKey: record.issueKey,
          assigneeAccountId: record.intent.assigneeAccountId
        });
      } catch (error) {
        assignment = {
          issueKey: record.issueKey,
          assigneeAccountId: record.intent.assigneeAccountId,
          success: false,
          code: error.code ?? "jira_assignment_failed",
          message: error.message
        };
      }

      await persist({
        status: "assigned",
        assignment: {
          status: assignment.success ? "succeeded" : "failed",
          result: assignment
        },
        lastError: assignment.success ? undefined : (assignment.message || "Jira assignment did not complete.")
      });
    }

    if (record.links?.status !== "succeeded") {
      await persist({
        status: "linking",
        links: {
          status: "in_progress",
          results: record.links?.results ?? []
        }
      });

      let linkResults;
      try {
        linkResults = await adapter.linkCustomerIssues({
          engineeringIssueKey: record.issueKey,
          customerIssueKeys: record.intent.customerIssueKeys,
          linkTypeName: record.intent.linkTypeName
        });
        if (!Array.isArray(linkResults)) throw new Error("Jira returned an invalid issue-link result.");
      } catch (error) {
        linkResults = record.intent.customerIssueKeys.map((customerIssueKey) => ({
          customerIssueKey,
          success: false,
          code: error.code ?? "jira_link_failed",
          message: error.message
        }));
      }

      const allLinksSucceeded = record.intent.customerIssueKeys.every((customerIssueKey) =>
        linkResults.some((item) => item.customerIssueKey === customerIssueKey && item.success)
      );
      await persist({
        status: "linking",
        links: {
          status: allLinksSucceeded ? "succeeded" : "partial",
          results: linkResults
        },
        lastError: allLinksSucceeded ? undefined : "One or more customer issue links did not complete."
      });
    }

    const assignmentSucceeded = record.assignment?.result?.success === true;
    const linksSucceeded = record.links?.status === "succeeded";
    const completed = assignmentSucceeded && linksSucceeded;
    await persist({
      status: completed ? "completed" : "partial",
      completedAt: completed ? new Date(now()).toISOString() : undefined,
      lastError: completed ? undefined : "Assignment or one or more issue links need recovery."
    }, completed ? 0 : now() - 1);

    return record;
  }

  async function approveRecommendations(payload, invocationContext) {
    const request = validateApprovalRequest(payload);
    const identity = requireContext(invocationContext);
    const response = { created: [], failures: [], pending: [] };
    let snapshot;
    let metadataAndUsers;

    async function getSnapshot() {
      if (snapshot) return snapshot;
      const analysisKey = scopedKey("analysis", identity, request.analysisId);
      snapshot = await store.get(analysisKey);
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
      return snapshot;
    }

    async function getMetadataAndUsers() {
      if (metadataAndUsers) return metadataAndUsers;
      metadataAndUsers = Promise.all([
        getProjectCreationMetadata({ projectKey: request.targetProjectKey }),
        adapter.listAssignableUsers({ projectKey: request.targetProjectKey })
      ]).then(([metadata, assignableResult]) => {
        if (metadata.truncated) {
          throw new Error("Jira issue-type metadata is incomplete. Refresh the project metadata before approval.");
        }
        if (!metadata.issueTypes.some((type) => type.id === request.issueTypeId)) {
          throw new Error("The selected issue type is not available for creation in the target project.");
        }
        if (!metadata.linkTypes.some((type) => linkTypeMatches(type, request.linkTypeName))) {
          throw new Error("The selected issue link type is not configured on this Jira site.");
        }
        return { metadata, usersById: new Map(assignableResult.users.map((user) => [user.accountId, user])) };
      });
      return metadataAndUsers;
    }

    for (const approved of request.approvedClusters) {
      const operationKey = approvalKey(identity.cloudId, request.targetProjectKey, approved.clusterId);
      let existing = await store.getApproval(operationKey);

      if (existing?.status === "completed") {
        addOperationToResponse(existing, response, true);
        continue;
      }

      let record;
      let reservationToken;
      if (existing) {
        if (existing.leaseExpiresAt > now()) {
          addOperationToResponse(existing, response);
          continue;
        }

        reservationToken = createId();
        const recoveryRecord = {
          ...existing,
          status: "recovering",
          reservationToken,
          reservedByAccountId: identity.accountId,
          leaseExpiresAt: now() + APPROVAL_LEASE_MS,
          updatedAt: new Date(now()).toISOString()
        };
        const claim = await store.claimApproval(operationKey, recoveryRecord, { now: now() });
        if (!claim.claimed) {
          addOperationToResponse(claim.record ?? existing, response, claim.record?.status === "completed");
          continue;
        }
        record = claim.record ?? recoveryRecord;
        reservationToken = record.reservationToken;
      } else {
        let analysis;
        let lookup;
        try {
          analysis = await getSnapshot();
          const cluster = analysis.clusters.find((item) => item.id === approved.clusterId);
          const recommendation = analysis.recommendations.find((item) => item.clusterId === approved.clusterId);
          if (!cluster || cluster.coverageStatus !== "uncovered" ||
              recommendation?.evidenceStatus !== "supported") {
            response.failures.push({
              clusterId: approved.clusterId,
              stage: "validation",
              code: "cluster_not_approvable",
              message: "Only uncovered clusters with a supported owner recommendation can be approved."
            });
            continue;
          }

          lookup = await getMetadataAndUsers();
          const owner = lookup.usersById.get(approved.assigneeAccountId);
          if (!owner || owner.active === false) {
            response.failures.push({
              clusterId: approved.clusterId,
              stage: "validation",
              code: "assignee_not_assignable",
              message: "The selected owner is not in the current project's assignable-user list."
            });
            continue;
          }

          reservationToken = createId();
          const initialRecord = {
            schemaVersion: 2,
            cloudId: identity.cloudId,
            clusterId: cluster.id,
            analysisId: analysis.analysisId,
            targetProjectKey: request.targetProjectKey,
            status: "reserved",
            reservationToken,
            reservedByAccountId: identity.accountId,
            leaseExpiresAt: now() + APPROVAL_LEASE_MS,
            createdAt: new Date(now()).toISOString(),
            updatedAt: new Date(now()).toISOString(),
            intent: {
              projectKey: request.targetProjectKey,
              issueTypeId: request.issueTypeId,
              summary: approved.summary,
              description: formatExecutionPack(cluster, analysis, recommendation, owner, approved.summary),
              assigneeAccountId: owner.accountId,
              assigneeDisplayName: owner.displayName,
              linkTypeName: request.linkTypeName,
              customerIssueKeys: Array.isArray(cluster.customerIssueKeys) ? cluster.customerIssueKeys : [],
              idempotencyMarker: cluster.id
            },
            creation: { status: "pending" },
            assignment: { status: "pending" },
            links: { status: "pending", results: [] }
          };
          const claim = await store.claimApproval(operationKey, initialRecord, { now: now() });
          if (!claim.claimed) {
            addOperationToResponse(claim.record, response, claim.record?.status === "completed");
            continue;
          }
          record = claim.record ?? initialRecord;
        } catch (error) {
          response.failures.push({
            clusterId: approved.clusterId,
            stage: "validation",
            code: error.code ?? "approval_validation_failed",
            message: error.message
          });
          continue;
        }
      }

      try {
        const processed = await processApproval(operationKey, record, reservationToken);
        addOperationToResponse(processed, response);
      } catch (error) {
        response.failures.push({
          clusterId: record.clusterId,
          stage: "recovery",
          code: error.code ?? "approval_recovery_failed",
          message: error.message
        });
      }
    }

    return response;
  }

  return {
    getProjectOptions,
    getAssignableUsers,
    getProjectCreationMetadata,
    getDashboardData,
    approveRecommendations
  };
}
