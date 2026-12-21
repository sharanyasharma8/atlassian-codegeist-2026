import { MAX_APPROVED_CLUSTERS_PER_INVOCATION } from "../shared/contracts.mjs";

export function validateApprovalReview(state) {
  const {
    analysis,
    engineeringProjectKey,
    selectedApprovalClusters,
    creationMetadataLoading,
    creationMetadataProjectKey,
    creationMetadataError,
    creationMetadata,
    issueTypeId,
    linkTypeName,
    owners = {},
    recommendationsByCluster = {},
    summaries = {}
  } = state ?? {};

  if (!analysis?.analysisId) return "The analysis snapshot is missing. Run the analysis again.";
  if (analysis.coverage?.analysisComplete !== true) {
    return "The analysis is incomplete. New engineering issues cannot be approved from incomplete results.";
  }
  if (analysis.scope?.targetProjectKey !== engineeringProjectKey) {
    return "The selected engineering project no longer matches this analysis. Run the analysis again.";
  }
  if (!Array.isArray(selectedApprovalClusters) || !selectedApprovalClusters.length) {
    return "Select at least one uncovered cluster with a supported owner recommendation.";
  }
  if (selectedApprovalClusters.length > MAX_APPROVED_CLUSTERS_PER_INVOCATION) {
    return "Approve one cluster per invocation. Submit additional clusters in separate approval requests.";
  }
  if (creationMetadataLoading || creationMetadataProjectKey !== engineeringProjectKey) {
    return "Wait for Jira issue and link types to load for the selected engineering project.";
  }
  if (creationMetadataError) {
    return "Jira issue and link types could not be loaded. Resolve the error before approving changes.";
  }
  const issueTypes = Array.isArray(creationMetadata?.issueTypes)
    ? creationMetadata.issueTypes
    : [];
  const linkTypes = Array.isArray(creationMetadata?.linkTypes)
    ? creationMetadata.linkTypes
    : [];
  if (creationMetadata?.truncated) {
    return "Jira issue type options are incomplete. Refresh project metadata before approving changes.";
  }
  if (!issueTypes.some((item) => String(item?.id) === String(issueTypeId ?? ""))) {
    return "Select an issue type returned by Jira for the selected project.";
  }
  if (!linkTypes.some((item) => item?.name === linkTypeName)) {
    return "Select a link type returned by this Jira site.";
  }

  for (const cluster of selectedApprovalClusters) {
    const recommendedOwner = recommendationsByCluster[cluster.id]?.chosenDeveloper?.accountId ?? "";
    const selectedOwner = owners[cluster.id] ?? recommendedOwner;
    const defaultSummary = typeof cluster.title === "string" ? cluster.title.trim() : "";
    const summary = summaries[cluster.id] ?? defaultSummary;
    if (!selectedOwner) return "Select a developer for " + (cluster.title || "this cluster") + ".";
    if (typeof summary !== "string" || !summary.trim()) {
      return "Enter an issue summary for " + (cluster.title || "this cluster") + ".";
    }
  }

  return "";
}

/**
 * Runs the only frontend approval invocation after validation has succeeded.
 * The in-flight ref is set synchronously before awaiting the resolver so a
 * second click cannot submit a duplicate request.
 */
export async function invokeApprovalOnce({ validate, invoke, payload, inFlightRef }) {
  if (inFlightRef?.current) return { status: "busy" };

  const validationError = validate();
  if (validationError) return { status: "invalid", error: validationError };
  if (typeof invoke !== "function") throw new TypeError("An approval invoke function is required.");
  if (!inFlightRef || typeof inFlightRef !== "object") {
    throw new TypeError("An approval in-flight reference is required.");
  }

  inFlightRef.current = true;
  try {
    const result = await invoke("approveRecommendations", payload);
    return { status: "success", result };
  } catch (error) {
    return { status: "error", error };
  } finally {
    inFlightRef.current = false;
  }
}

/**
 * Keep the manager allocation selection aligned with the one-cluster resolver
 * limit. Selecting another cluster replaces the current selection.
 */
export function toggleSingleApprovalSelection(currentSelection, clusterId) {
  const selected = Array.isArray(currentSelection) ? currentSelection : [];
  if (selected.length === 1 && selected[0] === clusterId) return [];
  return [clusterId];
}

/**
 * Append a new one-cluster approval response without discarding earlier runs.
 */
export function appendApprovalRun(currentRuns, payload, result) {
  const runs = Array.isArray(currentRuns) ? currentRuns : [];
  return [...runs, { payload, result }];
}

/**
 * Replace only the response for the run being retried; retain every other run.
 */
export function updateApprovalRunResult(currentRuns, runIndex, result) {
  const runs = Array.isArray(currentRuns) ? currentRuns : [];
  if (!Number.isInteger(runIndex) || runIndex < 0 || runIndex >= runs.length) {
    return runs;
  }
  return runs.map((run, index) => index === runIndex ? { ...run, result } : run);
}

/**
 * Cluster IDs that already have a resolver operation response in this
 * analysis. Validation-only failures did not reserve or write an operation
 * and therefore remain selectable after the manager corrects the input.
 */
export function getPreviouslySubmittedClusterIds(approvalRuns) {
  const clusterIds = new Set();
  const entries = (value) => Array.isArray(value) ? value : [];

  for (const run of entries(approvalRuns)) {
    const result = run?.result;
    if (!result) continue;

    for (const key of ["created", "pending", "conflicts"]) {
      for (const item of entries(result[key])) {
        if (typeof item?.clusterId === "string" && item.clusterId) {
          clusterIds.add(item.clusterId);
        }
      }
    }

    for (const failure of entries(result.failures)) {
      if (failure?.stage !== "validation" &&
          typeof failure?.clusterId === "string" && failure.clusterId) {
        clusterIds.add(failure.clusterId);
      }
    }
  }

  return clusterIds;
}

