function toArray(value) {
  return Array.isArray(value) ? value : [];
}

function listText(values) {
  const items = toArray(values);
  return items.length ? items.join(", ") : "None recorded";
}

export function buildExecutionPackPreview(cluster, owner, developerSummary, data, recommendation) {
  const historicalKeys = toArray(recommendation?.relatedHistoricalIssueKeys);
  const recommendedDeveloper = recommendation?.chosenDeveloper;
  const originalRecommendedDeveloper = recommendedDeveloper?.displayName
    ? recommendedDeveloper.displayName + " (" + recommendedDeveloper.accountId + ")"
    : recommendedDeveloper?.accountId ?? "Not available";
  const scope = data?.scope ?? {};

  return [
    { title: "Recurring customer problem", value: cluster.title || "Unspecified problem cluster" },
    { title: "Customer issues", value: listText(cluster.customerIssueKeys) },
    {
      title: "Analysis scope",
      value: "Customer project: " + listText(scope.customerProjectKeys) +
        " → " + listText(scope.engineeringProjectKeys) +
        " over " + (scope.lookbackDays ?? "Not available") + " days."
    },
    {
      title: "Cluster evidence",
      value: cluster.clusterExplanation ?? cluster.coverageExplanation ?? "No additional explanation was returned."
    },
    { title: "Shared terms", value: listText(cluster.sharedTerms) },
    {
      title: "Original recommended developer",
      value: originalRecommendedDeveloper
    },
    {
      title: "Historical assignment evidence supporting the original recommendation",
      value: listText(historicalKeys)
    },
    {
      title: "Manager-selected final owner",
      value: owner?.displayName
        ? owner.displayName + " (" + owner.accountId + ")"
        : "No owner selected"
    },
    {
      title: "Recorded unresolved assigned work for the manager-selected final owner at analysis time",
      value: developerSummary?.openAssignedIssueCount ?? "Not available"
    },
    {
      title: "Recorded overdue assigned work for the manager-selected final owner at analysis time",
      value: developerSummary?.overdueAssignedIssueCount ?? "Not available"
    },
    {
      title: "Proposed next action",
      value: "Review the linked customer reports, confirm the failure mode and record the investigation outcome."
    }
  ];
}
