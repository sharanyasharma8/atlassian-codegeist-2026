import React, { useEffect, useMemo, useRef, useState } from "react";
import ForgeReconciler, {
  Box,
  Button,
  Heading,
  HelperMessage,
  Inline,
  Label,
  Link,
  Lozenge,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Text,
  Textfield,
  xcss
} from "@forge/react";
import { invoke } from "@forge/bridge";
import { COVERAGE_STATUS, DEFAULT_LOOKBACK_DAYS } from "../shared/contracts.mjs";
import {
  getPreviouslySubmittedClusterIds,
  invokeApprovalOnce,
  toggleSingleApprovalSelection,
  validateApprovalReview
} from "./approval-validation.mjs";
import { creationBadgeAppearance, deriveApprovalResultView, getIntentConflictFields } from "./approval-results.mjs";
import { buildExecutionPackPreview } from "./execution-pack.mjs";

const cardStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "radius.small",
  padding: "space.200"
});

const subtleCardStyles = xcss({
  backgroundColor: "color.background.neutral.subtle",
  borderRadius: "radius.small",
  padding: "space.150"
});

const pageStyles = xcss({
  padding: "space.300"
});

const STEPS = [
  "Overview",
  "Problem clusters",
  "Team and allocation",
  "Confirm changes"
];

const LOOKBACK_OPTIONS = [30, 60, 90, 180, 365].map((days) => ({
  label: days + " days",
  value: String(days)
}));

function toArray(value) {
  return Array.isArray(value) ? value : [];
}

function getProjectOption(projects, key) {
  const project = projects.find((item) => item.key === key);
  return project
    ? { label: project.name + " (" + project.key + ")", value: project.key }
    : null;
}

function statusDetails(status) {
  switch (status) {
    case COVERAGE_STATUS.CONFIRMED:
      return { label: "Confirmed link", appearance: "success" };
    case COVERAGE_STATUS.POSSIBLE:
      return { label: "Possible match", appearance: "warning" };
    case COVERAGE_STATUS.UNCOVERED:
      return { label: "No match found", appearance: "warning" };
    case COVERAGE_STATUS.INCOMPLETE:
      return { label: "Incomplete analysis", appearance: "warning" };
    case COVERAGE_STATUS.INSUFFICIENT_EVIDENCE:
      return { label: "Insufficient evidence", appearance: "neutral" };
    default:
      return { label: "Not classified", appearance: "neutral" };
  }
}

function formatDate(value) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

function listText(values) {
  return toArray(values).length ? toArray(values).join(", ") : "None recorded";
}

function priorityMix(cluster) {
  const counts = cluster?.priorityCounts;
  if (!counts || typeof counts !== "object") {
    return cluster?.highestPriority ?? "Not available";
  }

  const entries = Object.entries(counts).filter(([, count]) => Number(count) > 0);
  return entries.length
    ? entries.map(([priority, count]) => priority + ": " + count).join(", ")
    : "Not available";
}


function relatedEvidence(developer, clusterId) {
  const evidence = developer?.historicalEvidenceByCluster?.[clusterId];
  if (Array.isArray(evidence)) return evidence;

  const keys = developer?.relatedResolvedIssueKeysByCluster?.[clusterId] ?? [];
  return toArray(keys).map((issueKey) => ({ issueKey }));
}

function relatedIssueKeys(developer, clusterId) {
  const evidenceKeys = relatedEvidence(developer, clusterId)
    .map((item) => item.issueKey)
    .filter(Boolean);
  if (evidenceKeys.length) return [...new Set(evidenceKeys)].sort();

  return toArray(developer?.relatedResolvedIssueKeysByCluster?.[clusterId]);
}

function developerName(users, accountId) {
  return users.find((user) => user.accountId === accountId)?.displayName ?? "Unknown developer";
}

function failedLinkText(value) {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "Unknown customer issue link failure";

  const issueKey = value.customerIssueKey || value.issueKey || "Customer issue";
  const reason = value.message || value.code;
  return reason ? issueKey + ": " + reason : issueKey;
}

function issueSummaryFor(cluster) {
  return typeof cluster?.title === "string" ? cluster.title.trim() : "";
}



function Metric({ label, value, detail }) {
  return (
    <Box xcss={cardStyles}>
      <Stack space="space.050">
        <Text color="color.text.subtle">{label}</Text>
        <Heading size="xlarge">{String(value ?? 0)}</Heading>
        {detail ? <Text color="color.text.subtle">{detail}</Text> : null}
      </Stack>
    </Box>
  );
}

function LabeledField({ label, id, children, help }) {
  return (
    <Stack space="space.050">
      <Label labelFor={id}>{label}</Label>
      {children}
      {help ? <HelperMessage>{help}</HelperMessage> : null}
    </Stack>
  );
}

function CoverageLozenge({ status }) {
  const details = statusDetails(status);
  return <Lozenge appearance={details.appearance}>{details.label}</Lozenge>;
}

function ClusterCard({ cluster, coverageStatus, selected, onSelect }) {
  return (
    <Box xcss={selected ? cardStyles : subtleCardStyles}>
      <Stack space="space.100">
        <Inline alignBlock="center" spread="space-between" shouldWrap>
          <Heading size="small">{cluster.title || "Untitled problem cluster"}</Heading>
          <CoverageLozenge status={coverageStatus} />
        </Inline>
        <Inline space="space.200" shouldWrap>
          <Text>{cluster.ticketCount ?? toArray(cluster.customerIssueKeys).length} customer tickets</Text>
          <Text color="color.text.subtle">Priority: {priorityMix(cluster)}</Text>
        </Inline>
        <Text color="color.text.subtle">Shared terms: {listText(cluster.sharedTerms)}</Text>
        <Button appearance={selected ? "primary" : "default"} onClick={onSelect}>
          {selected ? "Selected" : "Inspect cluster"}
        </Button>
      </Stack>
    </Box>
  );
}

function EvidenceRow({ developer, clusterId, scopeLabel }) {
  const keys = relatedIssueKeys(developer, clusterId);
  return (
    <Box xcss={subtleCardStyles}>
      <Stack space="space.050">
        <Heading size="small">{developer.displayName}</Heading>
        <Text>Relevant completed issues: {keys.length}</Text>
        <Text color="color.text.subtle">Previous work: {listText(keys)}</Text>
        <Inline space="space.200" shouldWrap>
          <Text>Open assigned: {developer.openAssignedIssueCount ?? 0}</Text>
          <Text>Overdue assigned: {developer.overdueAssignedIssueCount ?? 0}</Text>
        </Inline>
        <Text color="color.text.subtle">
          Assigned-work scope: {scopeLabel || "Not available"}. Counts as of {developer.workloadAsOf || "date not returned"}.
        </Text>
      </Stack>
    </Box>
  );
}

function App() {
  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState("");
  const [customerProjectKey, setCustomerProjectKey] = useState("");
  const [engineeringProjectKey, setEngineeringProjectKey] = useState("");
  const [lookbackDays, setLookbackDays] = useState(DEFAULT_LOOKBACK_DAYS);

  const [assignableUsers, setAssignableUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState("");
  const [usersTruncated, setUsersTruncated] = useState(false);
  const [userWarnings, setUserWarnings] = useState([]);

  const [analysis, setAnalysis] = useState(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const [stage, setStage] = useState(0);
  const [selectedClusterId, setSelectedClusterId] = useState("");

  const [owners, setOwners] = useState({});
  const [summaries, setSummaries] = useState({});
  const [selectedForApproval, setSelectedForApproval] = useState([]);

  const [issueTypeId, setIssueTypeId] = useState("");
  const [linkTypeName, setLinkTypeName] = useState("");
  const [creationMetadata, setCreationMetadata] = useState({ issueTypes: [], linkTypes: [], truncated: false, warnings: [] });
  const [creationMetadataLoading, setCreationMetadataLoading] = useState(false);
  const [creationMetadataError, setCreationMetadataError] = useState("");
  const [creationMetadataProjectKey, setCreationMetadataProjectKey] = useState("");

  const analysisRequestRef = useRef(0);
  const approvalInFlightRef = useRef(false);

  const [approvalLoading, setApprovalLoading] = useState(false);
  const [approvalError, setApprovalError] = useState("");
  const [approvalRuns, setApprovalRuns] = useState([]);
  const approvalResult = approvalRuns.length
    ? approvalRuns[approvalRuns.length - 1].result
    : null;

  useEffect(() => {
    let active = true;
    setProjectsLoading(true);
    setProjectsError("");

    invoke("getProjectOptions", { query: "" })
      .then((result) => {
        if (!active) return;
        if (!Array.isArray(result?.projects)) {
          throw new Error("The Jira project response did not contain a project list.");
        }
        setProjects(result.projects);
      })
      .catch((error) => {
        if (!active) return;
        setProjectsError(error?.message || "Unable to load Jira projects. Check your Jira access and try again.");
      })
      .finally(() => {
        if (active) setProjectsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Only show issue and link types exposed by the selected Jira target project/site.
  // Keep creation choices tied to the currently selected target project.
  useEffect(() => {
    let active = true;

    setAssignableUsers([]);
    setUsersError("");
    setUsersTruncated(false);
    setUserWarnings([]);

    if (!engineeringProjectKey) {
      setUsersLoading(false);
      return () => {
        active = false;
      };
    }

    setUsersLoading(true);
    invoke("getAssignableUsers", { projectKey: engineeringProjectKey, query: "" })
      .then((result) => {
        if (!active) return;
        if (!Array.isArray(result?.users) || typeof result.truncated !== "boolean" || !Array.isArray(result.warnings)) {
          throw new Error("The assignable-user response did not match the shared contract.");
        }
        setAssignableUsers(result.users.filter((user) => user?.active !== false));
        setUsersTruncated(result.truncated);
        setUserWarnings(result.warnings);
      })
      .catch((error) => {
        if (!active) return;
        setAssignableUsers([]);
        setUsersTruncated(false);
        setUserWarnings([]);
        setUsersError(error?.message || "Unable to load users assignable in the selected engineering project.");
      })
      .finally(() => {
        if (active) setUsersLoading(false);
      });

    return () => {
      active = false;
    };
  }, [engineeringProjectKey]);

  useEffect(() => {
    let active = true;

    setCreationMetadataProjectKey("");
    setCreationMetadata({ issueTypes: [], linkTypes: [], truncated: false, warnings: [] });
    setIssueTypeId("");
    setLinkTypeName("");
    setCreationMetadataError("");

    if (!engineeringProjectKey) {
      setCreationMetadataLoading(false);
      return () => {
        active = false;
      };
    }

    setCreationMetadataLoading(true);
    invoke("getProjectCreationMetadata", { projectKey: engineeringProjectKey })
      .then((result) => {
        if (!active) return;
        if (!Array.isArray(result?.issueTypes) || !Array.isArray(result?.linkTypes)) {
          throw new Error("The Jira creation metadata response did not match the shared contract.");
        }
        const issueTypes = result.issueTypes.filter((item) => item && item.id != null && item.name);
        const linkTypes = result.linkTypes.filter((item) => item && item.name);
        setCreationMetadata({
          issueTypes,
          linkTypes,
          truncated: result.truncated === true,
          warnings: toArray(result.warnings)
        });
        setCreationMetadataProjectKey(engineeringProjectKey);
      })
      .catch((error) => {
        if (!active) return;
        setCreationMetadata({ issueTypes: [], linkTypes: [], truncated: false, warnings: [] });
        setCreationMetadataProjectKey("");
        setCreationMetadataError(error?.message || "Unable to load issue creation metadata for this project.");
      })
      .finally(() => {
        if (active) setCreationMetadataLoading(false);
      });

    return () => {
      active = false;
    };
  }, [engineeringProjectKey]);

  const clusters = useMemo(() => toArray(analysis?.clusters), [analysis]);
  const developerSummaries = useMemo(
    () => toArray(analysis?.developerSummaries),
    [analysis]
  );

  const selectedCluster = clusters.find((cluster) => cluster.id === selectedClusterId) ?? null;
  const analysisComplete = analysis?.coverage?.analysisComplete === true;

  function displayedCoverageStatus(cluster) {
    if (!analysisComplete && cluster?.coverageStatus === COVERAGE_STATUS.UNCOVERED) {
      return COVERAGE_STATUS.INCOMPLETE;
    }
    return cluster?.coverageStatus;
  }

  const coverageCounts = useMemo(() => {
    const counts = {
      confirmed: 0,
      possible: 0,
      uncovered: 0,
      insufficient: 0,
      incomplete: 0
    };

    for (const cluster of clusters) {
      switch (displayedCoverageStatus(cluster)) {
        case COVERAGE_STATUS.CONFIRMED:
          counts.confirmed += 1;
          break;
        case COVERAGE_STATUS.POSSIBLE:
          counts.possible += 1;
          break;
        case COVERAGE_STATUS.UNCOVERED:
          counts.uncovered += 1;
          break;
        case COVERAGE_STATUS.INSUFFICIENT_EVIDENCE:
          counts.insufficient += 1;
          break;
        case COVERAGE_STATUS.INCOMPLETE:
          counts.incomplete += 1;
          break;
        default:
          break;
      }
    }

    return counts;
  }, [analysis, clusters]);

  const recommendationsByCluster = useMemo(() => {
    return Object.fromEntries(
      toArray(analysis?.recommendations).map((item) => [item.clusterId, item])
    );
  }, [analysis]);

  const previouslySubmittedClusterIds = useMemo(
    () => getPreviouslySubmittedClusterIds(approvalRuns),
    [approvalRuns]
  );

  const eligibleClusters = useMemo(() => {
    if (!analysisComplete) return [];

    return clusters.filter((cluster) => {
      const recommendation = recommendationsByCluster[cluster.id];
      return (
        displayedCoverageStatus(cluster) === COVERAGE_STATUS.UNCOVERED &&
        Number(cluster.ticketCount ?? toArray(cluster.customerIssueKeys).length) >= 2 &&
        recommendation?.evidenceStatus === "supported" &&
        Boolean(recommendation?.chosenDeveloper?.accountId)
      );
    });
  }, [analysis, analysisComplete, clusters, recommendationsByCluster]);

  const selectedApprovalClusters = eligibleClusters.filter((cluster) =>
    !previouslySubmittedClusterIds.has(cluster.id) && selectedForApproval.includes(cluster.id)
  );

  const projectOptions = projects.map((project) => ({
    label: project.name + " (" + project.key + ")",
    value: project.key
  }));
  const assignableUserOptions = assignableUsers
    .filter((user) => user?.accountId && user?.displayName)
    .map((user) => ({
      label: user.displayName,
      value: user.accountId
    }));
  const issueTypeOptions = creationMetadata.issueTypes.map((item) => ({
    label: item.name,
    value: String(item.id)
  }));
  const linkTypeOptions = creationMetadata.linkTypes.map((item) => ({
    label: item.name,
    value: item.name
  }));
  const creationMetadataCurrent =
    Boolean(engineeringProjectKey) &&
    creationMetadataProjectKey === engineeringProjectKey &&
    !creationMetadataLoading &&
    !creationMetadataError;

  function resetAnalysis() {
    analysisRequestRef.current += 1;
    setAnalysisLoading(false);
    setAnalysis(null);
    setAnalysisError("");
    setSelectedClusterId("");
    setOwners({});
    setSummaries({});
    setSelectedForApproval([]);
    setApprovalRuns([]);
    setApprovalError("");
    setStage(0);
  }

  async function runAnalysis() {
    if (!customerProjectKey || !engineeringProjectKey) {
      setAnalysisError("Select both a customer project and an engineering project before analysing.");
      return;
    }
    if (customerProjectKey === engineeringProjectKey) {
      setAnalysisError("Choose different customer and engineering projects.");
      return;
    }
    if (analysisLoading) return;

    const requestId = ++analysisRequestRef.current;
    setAnalysisLoading(true);
    setAnalysisError("");
    setAnalysis(null);
    setSelectedClusterId("");
    setOwners({});
    setSummaries({});
    setSelectedForApproval([]);
    setApprovalResult(null);
    setApprovalError("");
    setLastApprovalPayload(null);

    try {
      const result = await invoke("getDashboardData", {
        customerProjectKeys: [customerProjectKey],
        engineeringProjectKeys: [engineeringProjectKey],
        targetProjectKey: engineeringProjectKey,
        lookbackDays
      });

      if (requestId !== analysisRequestRef.current) return;
      if (
        !result ||
        typeof result.analysisId !== "string" ||
        !result.analysisId ||
        !result.scope ||
        result.scope.targetProjectKey !== engineeringProjectKey ||
        !result.coverage ||
        typeof result.coverage.analysisComplete !== "boolean" ||
        !Array.isArray(result.clusters) ||
        !Array.isArray(result.developerSummaries) ||
        !Array.isArray(result.recommendations)
      ) {
        throw new Error("The analysis response did not match the shared dashboard contract.");
      }

      setAnalysis(result);
      setSelectedClusterId(result.clusters[0]?.id ?? "");
      setOwners(
        Object.fromEntries(
          result.recommendations
            .filter((item) => item?.chosenDeveloper?.accountId)
            .map((item) => [item.clusterId, item.chosenDeveloper.accountId])
        )
      );
      setSummaries(
        Object.fromEntries(
          result.clusters
            .filter((cluster) => cluster?.id)
            .map((cluster) => [cluster.id, issueSummaryFor(cluster)])
        )
      );
      setSelectedForApproval([]);
      setStage(0);
    } catch (error) {
      if (requestId === analysisRequestRef.current) {
        setAnalysisError(error?.message || "Analysis failed. Check project permissions and try again.");
      }
    } finally {
      if (requestId === analysisRequestRef.current) setAnalysisLoading(false);
    }
  }

  function selectedOwner(cluster) {
    const recommendation = recommendationsByCluster[cluster.id];
    return owners[cluster.id] ?? recommendation?.chosenDeveloper?.accountId ?? "";
  }

  function developerSummary(accountId) {
    return developerSummaries.find((item) => item.accountId === accountId) ?? null;
  }

  function toggleApprovalSelection(clusterId) {
    if (previouslySubmittedClusterIds.has(clusterId)) return;
    setSelectedForApproval((current) => toggleSingleApprovalSelection(current, clusterId));
  }

  function makeApprovalPayload() {
    return {
      analysisId: analysis.analysisId,
      targetProjectKey: analysis.scope.targetProjectKey,
      issueTypeId: issueTypeId.trim(),
      linkTypeName: linkTypeName.trim(),
      approvedClusters: selectedApprovalClusters.map((cluster) => ({
        clusterId: cluster.id,
        assigneeAccountId: selectedOwner(cluster),
        summary: (summaries[cluster.id] ?? issueSummaryFor(cluster)).trim()
      }))
    };
  }

  function validateReview() {
    return validateApprovalReview({
      analysis,
      engineeringProjectKey,
      selectedApprovalClusters,
      creationMetadataLoading,
      creationMetadataProjectKey,
      creationMetadataError,
      creationMetadata,
      issueTypeId,
      linkTypeName,
      owners,
      recommendationsByCluster,
      summaries
    });
  }

  async function submitApproval(payload, isRetry = false, retryRunIndex = -1) {
    if (approvalInFlightRef.current) return;
    setApprovalLoading(true);
    setApprovalError("");

    try {
      const outcome = await invokeApprovalOnce({
        validate: isRetry ? () => "" : validateReview,
        invoke,
        payload,
        inFlightRef: approvalInFlightRef
      });
      if (outcome.status === "busy") return;
      if (outcome.status === "invalid") {
        setApprovalError(outcome.error);
        return;
      }
      if (outcome.status === "error") throw outcome.error;

      const result = outcome.result;
      if (!result || !Array.isArray(result.created) || !Array.isArray(result.failures) || !Array.isArray(result.pending) || !Array.isArray(result.conflicts)) {
        throw new Error("The approval response did not contain the required created, failures, pending and conflicts results.");
      }
      if (isRetry) {
        if (Number.isInteger(retryRunIndex) && retryRunIndex >= 0) {
          setApprovalRuns((current) => current.map((run, index) => (
            index === retryRunIndex ? { ...run, result } : run
          )));
        }
      } else {
        setApprovalRuns((current) => [...current, { payload, result }]);
        const hasTrackedOperation =
          result.created.length > 0 ||
          result.pending.length > 0 ||
          result.conflicts.length > 0 ||
          result.failures.some((failure) => failure?.stage !== "validation" && failure?.clusterId);
        if (hasTrackedOperation) setSelectedForApproval([]);
        setStage(3);
      }
    } catch (error) {
      setApprovalError(error?.message || "The Jira operation failed. Review the error and try again.");
    } finally {
      setApprovalLoading(false);
    }
  }

  async function confirmApproval() {
    if (approvalInFlightRef.current) return;
    const payload = makeApprovalPayload();
    await submitApproval(payload, false);
  }

  async function retryIncompleteOperations(runIndex) {
    const run = approvalRuns[runIndex];
    if (!run?.payload) return;
    await submitApproval(run.payload, true, runIndex);
  }

  const customerProjectName = getProjectOption(projects, customerProjectKey)?.label ?? customerProjectKey;
  const engineeringProjectName = getProjectOption(projects, engineeringProjectKey)?.label ?? engineeringProjectKey;
  const coverage = analysis?.coverage ?? {};
  const sourceCoverageWarnings = [
    ...(coverage.customer?.truncated ? ["Customer issue retrieval was truncated."] : []),
    ...(toArray(coverage.customer?.failedProjectKeys).length
      ? ["Customer project data was unavailable for: " + coverage.customer.failedProjectKeys.join(", ") + "."]
      : []),
    ...(coverage.engineering?.truncated ? ["Engineering issue retrieval was truncated."] : []),
    ...(toArray(coverage.engineering?.failedProjectKeys).length
      ? ["Engineering project data was unavailable for: " + coverage.engineering.failedProjectKeys.join(", ") + "."]
      : []),
    ...(coverage.history?.truncated ? ["Historical assignment retrieval was truncated."] : []),
    ...(coverage.activeWork?.truncated ? ["Active assigned-work retrieval was truncated."] : []),
    ...toArray(coverage.history?.warnings),
    ...toArray(coverage.activeWork?.warnings)
  ];
  const warnings = [...toArray(coverage.warnings), ...sourceCoverageWarnings];
  const approvalRunViews = approvalRuns.map((run, index) => ({
    index,
    view: deriveApprovalResultView(run.result)
  }));

  function renderStepNavigation() {
    return (
      <Inline space="space.100" shouldWrap>
        {STEPS.map((label, index) => (
          <Button
            key={label}
            appearance={stage === index ? "primary" : "default"}
            isDisabled={approvalLoading || (index > 0 && !analysis)}
            onClick={() => setStage(index)}
          >
            {index + 1}. {label}
          </Button>
        ))}
      </Inline>
    );
  }

  function renderOverview() {
    return (
      <Stack space="space.300">
        <Box xcss={cardStyles}>
          <Stack space="space.200">
            <Heading size="medium">Analysis scope</Heading>
            {projectsError ? (
              <SectionMessage appearance="error" title="Projects could not be loaded">
                <Text>{projectsError}</Text>
              </SectionMessage>
            ) : null}
            {projectsLoading ? (
              <Inline alignBlock="center" space="space.100">
                <Spinner label="Loading Jira projects" />
                <Text>Loading Jira projects visible to your account.</Text>
              </Inline>
            ) : null}
            {!projectsLoading && !projectsError && !projects.length ? (
              <SectionMessage appearance="warning" title="No Jira projects are available">
                <Text>Your account did not return any projects that can be selected for analysis.</Text>
              </SectionMessage>
            ) : null}
            <Inline space="space.200" shouldWrap>
              <Box>
                <LabeledField label="Customer project" id="customer-project">
                  <Select
                    options={projectOptions}
                    value={getProjectOption(projects, customerProjectKey)}
                    onChange={(option) => {
                      setCustomerProjectKey(option?.value ?? "");
                      resetAnalysis();
                    }}
                    placeholder="Select customer project"
                    id="customer-project"
                    isDisabled={projectsLoading || approvalLoading}
                    isSearchable
                  />
                </LabeledField>
              </Box>
              <Box>
                <LabeledField label="Engineering project" id="engineering-project">
                  <Select
                    options={projectOptions}
                    value={getProjectOption(projects, engineeringProjectKey)}
                    onChange={(option) => {
                      setEngineeringProjectKey(option?.value ?? "");
                      resetAnalysis();
                    }}
                    placeholder="Select engineering project"
                    id="engineering-project"
                    isDisabled={projectsLoading || approvalLoading}
                    isSearchable
                  />
                </LabeledField>
              </Box>
              <Box>
                <LabeledField label="Analysis time window" id="analysis-window">
                  <Select
                    options={LOOKBACK_OPTIONS}
                    value={LOOKBACK_OPTIONS.find((option) => option.value === String(lookbackDays))}
                    onChange={(option) => {
                      setLookbackDays(Number(option?.value ?? DEFAULT_LOOKBACK_DAYS));
                      resetAnalysis();
                    }}
                    isSearchable={false}
                    isDisabled={approvalLoading}
                    id="analysis-window"
                  />
                </LabeledField>
              </Box>
            </Inline>
            {customerProjectKey && customerProjectKey === engineeringProjectKey ? (
              <SectionMessage appearance="warning" title="Choose two different projects">
                <Text>The customer and engineering project selections cannot overlap.</Text>
              </SectionMessage>
            ) : null}
            <Inline alignBlock="center" space="space.150">
              <Button
                appearance="primary"
                onClick={runAnalysis}
                isDisabled={projectsLoading || analysisLoading || approvalLoading || !customerProjectKey || !engineeringProjectKey || customerProjectKey === engineeringProjectKey}
              >
                Analyse
              </Button>
              {analysisLoading ? (
                <Inline alignBlock="center" space="space.100">
                  <Spinner label="Analysing Jira issues" />
                  <Text>Analysing Jira issues and assignment history.</Text>
                </Inline>
              ) : null}
            </Inline>
            {analysisError ? (
              <SectionMessage appearance="error" title="Analysis could not be completed">
                <Text>{analysisError}</Text>
              </SectionMessage>
            ) : null}
          </Stack>
        </Box>

        {analysis ? (
          <Stack space="space.200">
            <Heading size="medium">Analysis overview</Heading>
            {!coverage.analysisComplete ? (
              <SectionMessage appearance="warning" title="Analysis coverage is incomplete">
                <Text>
                  Some selected Jira data could not be fully analysed. No-match findings and owner recommendations must not be treated as exhaustive.
                </Text>
              </SectionMessage>
            ) : (
              <SectionMessage appearance="success" title="Analysis completed">
                <Text>
                  Results cover the selected projects and the {analysis.scope?.lookbackDays ?? lookbackDays}-day analysis window, subject to the coverage details below.
                </Text>
              </SectionMessage>
            )}
            <Inline space="space.150" shouldWrap>
              <Metric
                label="Issues analysed"
                value={(coverage.customer?.fetchedCount ?? 0) + (coverage.engineering?.fetchedCount ?? 0)}
                detail={"Customer: " + (coverage.customer?.fetchedCount ?? 0) + ". Engineering: " + (coverage.engineering?.fetchedCount ?? 0) + "."}
              />
              <Metric label="Problem clusters" value={clusters.length} />
              <Metric label="Confirmed links" value={coverageCounts.confirmed} />
              <Metric label="Possible matches" value={coverageCounts.possible} />
              <Metric label="No matching work found" value={coverageCounts.uncovered} />
              <Metric label="Insufficient evidence" value={coverageCounts.insufficient} />
              <Metric label="Incomplete clusters" value={coverageCounts.incomplete} />
            </Inline>
            <Box xcss={cardStyles}>
              <Stack space="space.100">
                <Heading size="small">Analysis details</Heading>
                <Text>Customer project: {customerProjectName}</Text>
                <Text>Engineering project: {engineeringProjectName}</Text>
                <Text>Time window: {analysis.scope?.lookbackDays ?? lookbackDays} days</Text>
                <Text>Generated: {formatDate(analysis.generatedAt)}</Text>
                <Text>Historical issues checked: {coverage.history?.issueCount ?? 0}</Text>
                <Text>Active assigned-work issues checked: {coverage.activeWork?.issueCount ?? 0}</Text>
              </Stack>
            </Box>
            {warnings.length ? (
              <SectionMessage appearance="warning" title="Coverage warnings">
                <Stack space="space.050">
                  {warnings.map((warning, index) => (
                    <Text key={index}>{typeof warning === "string" ? warning : JSON.stringify(warning)}</Text>
                  ))}
                </Stack>
              </SectionMessage>
            ) : null}
            <Inline>
              <Button appearance="primary" onClick={() => setStage(1)} isDisabled={!analysis}>
                Review problem clusters
              </Button>
            </Inline>
          </Stack>
        ) : (
          <Box xcss={subtleCardStyles}>
            <Stack space="space.100">
              <Heading size="medium">Start with the Jira projects</Heading>
              <Text>
                Choose one customer project, one engineering project and a time window. The analysis will group recurring customer reports and show the engineering evidence found in that scope.
              </Text>
            </Stack>
          </Box>
        )}
      </Stack>
    );
  }

  function renderClusterDetails(cluster) {
    if (!cluster) {
      return (
        <Box xcss={subtleCardStyles}>
          <Text>Select a cluster to inspect its customer and engineering evidence.</Text>
        </Box>
      );
    }

    const confirmed = toArray(cluster.confirmedEngineeringLinks);
    const possible = toArray(cluster.possibleEngineeringMatches);

    return (
      <Box xcss={cardStyles}>
        <Stack space="space.200">
          <Inline alignBlock="center" spread="space-between" shouldWrap>
            <Heading size="medium">{cluster.title || "Untitled problem cluster"}</Heading>
            <CoverageLozenge status={displayedCoverageStatus(cluster)} />
          </Inline>
          <Text>{cluster.clusterExplanation || "No cluster explanation was supplied."}</Text>
          <Inline space="space.200" shouldWrap>
            <Text>Customer tickets: {cluster.ticketCount ?? toArray(cluster.customerIssueKeys).length}</Text>
            <Text>Priority mix: {priorityMix(cluster)}</Text>
          </Inline>
          <Stack space="space.050">
            <Heading size="small">Customer issues</Heading>
            <Text>{listText(cluster.customerIssueKeys)}</Text>
          </Stack>
          <Stack space="space.050">
            <Heading size="small">Shared terms</Heading>
            <Text>{listText(cluster.sharedTerms)}</Text>
          </Stack>

          {confirmed.length ? (
            <Stack space="space.100">
              <Heading size="small">Confirmed Jira relationships</Heading>
              {confirmed.map((item) => (
                <Box xcss={subtleCardStyles} key={item.issueKey}>
                  <Stack space="space.050">
                    <Inline alignBlock="center" space="space.100">
                      <Lozenge appearance="success">Recorded link</Lozenge>
                      <Text>{item.issueKey}</Text>
                    </Inline>
                    <Text>{item.summary || "No engineering issue summary returned."}</Text>
                    <Text color="color.text.subtle">Link type: {listText(item.linkTypes)}</Text>
                    <Text color="color.text.subtle">
                      Present in analysed engineering issues: {item.inAnalysedEngineeringIssues ? "Yes" : "No"}
                    </Text>
                  </Stack>
                </Box>
              ))}
              <Text color="color.text.subtle">
                A Jira link confirms a recorded relationship. It does not prove that the customer problem has been resolved.
              </Text>
            </Stack>
          ) : null}

          {possible.length ? (
            <Stack space="space.100">
              <Heading size="small">Possible engineering matches</Heading>
              {possible.map((item) => (
                <Box xcss={subtleCardStyles} key={item.issueKey}>
                  <Stack space="space.050">
                    <Inline alignBlock="center" space="space.100">
                      <Lozenge appearance="warning">Possible match</Lozenge>
                      <Text>{item.issueKey}</Text>
                    </Inline>
                    <Text>{item.summary || "No engineering issue summary returned."}</Text>
                    <Text color="color.text.subtle">Shared terms: {listText(item.sharedTerms)}</Text>
                    {item.averageSimilarity !== undefined ? (
                      <Text color="color.text.subtle">
                        Average text similarity: {Number(item.averageSimilarity).toFixed(3)}
                        {item.minimumSimilarity !== undefined
                          ? ". Minimum: " + Number(item.minimumSimilarity).toFixed(3)
                          : ""}
                      </Text>
                    ) : null}
                  </Stack>
                </Box>
              ))}
              <Text color="color.text.subtle">
                These are text-based suggestions, not confirmed Jira relationships.
              </Text>
            </Stack>
          ) : null}

          {!analysisComplete && displayedCoverageStatus(cluster) === COVERAGE_STATUS.INCOMPLETE ? (
            <SectionMessage appearance="warning" title="Coverage is incomplete">
              <Text>This cluster cannot be treated as uncovered because one or more selected Jira data sources were incomplete.</Text>
            </SectionMessage>
          ) : null}
          {!analysisComplete && possible.length ? (
            <SectionMessage appearance="warning" title="Possible matches may be incomplete">
              <Text>Some selected Jira data could not be fully read, so additional engineering matches may be missing.</Text>
            </SectionMessage>
          ) : null}
          {!confirmed.length && !possible.length && displayedCoverageStatus(cluster) !== COVERAGE_STATUS.INCOMPLETE ? (
            <SectionMessage
              appearance={displayedCoverageStatus(cluster) === COVERAGE_STATUS.UNCOVERED ? "warning" : "information"}
              title={
                displayedCoverageStatus(cluster) === COVERAGE_STATUS.UNCOVERED
                  ? "No matching engineering work found in the analysed data"
                  : "No confirmed or possible engineering issue is available"
              }
            >
              <Text>
                {cluster.coverageExplanation || "The result is limited to the selected engineering project and analysis period."}
              </Text>
            </SectionMessage>
          ) : null}
        </Stack>
      </Box>
    );
  }

  function renderClusters() {
    return (
      <Stack space="space.200">
        <Inline alignBlock="center" spread="space-between">
          <Heading size="medium">Problem clusters</Heading>
          <Text color="color.text.subtle">{clusters.length} clusters</Text>
        </Inline>
        {!clusters.length ? (
          <Box xcss={subtleCardStyles}>
            <Stack space="space.100">
              <Heading size="small">No problem clusters found</Heading>
              <Text>No customer issues in the selected scope formed a recurring cluster.</Text>
            </Stack>
          </Box>
        ) : (
          <Stack space="space.150">
            {clusters.map((cluster) => (
              <ClusterCard
                key={cluster.id}
                cluster={cluster}
                coverageStatus={displayedCoverageStatus(cluster)}
                selected={cluster.id === selectedClusterId}
                onSelect={() => setSelectedClusterId(cluster.id)}
              />
            ))}
          </Stack>
        )}
        {renderClusterDetails(selectedCluster)}
        <Inline spread="space-between">
          <Button onClick={() => setStage(0)}>Back to overview</Button>
          <Button appearance="primary" onClick={() => setStage(2)} isDisabled={!analysis}>
            Review team evidence and allocations
          </Button>
        </Inline>
      </Stack>
    );
  }

  function renderAllocationCard(cluster) {
    const recommendation = recommendationsByCluster[cluster.id];
    const hasSupportedOwner =
      recommendation?.evidenceStatus === "supported" &&
      Boolean(recommendation?.chosenDeveloper?.accountId) &&
      analysis?.coverage?.analysisComplete;
    const ownerId = selectedOwner(cluster);
    const currentOwner = assignableUsers.find((user) => user.accountId === ownerId);
    const selected = selectedForApproval.includes(cluster.id);
    const alreadySubmitted = previouslySubmittedClusterIds.has(cluster.id);

    return (
      <Box xcss={cardStyles} key={cluster.id}>
        <Stack space="space.150">
          <Inline alignBlock="center" spread="space-between" shouldWrap>
            <Heading size="small">{cluster.title}</Heading>
            {selected
              ? <Lozenge appearance="success">Selected for approval</Lozenge>
              : alreadySubmitted
                ? <Lozenge appearance="warning">Already submitted</Lozenge>
                : <Lozenge appearance="neutral">Not selected</Lozenge>}
          </Inline>
          <Text color="color.text.subtle">{cluster.ticketCount} customer tickets. {listText(cluster.customerIssueKeys)}</Text>
          {hasSupportedOwner ? (
            <>
              <SectionMessage appearance="information" title="Original recommendation">
                <Text>{recommendation.explanation}</Text>
              </SectionMessage>
              <LabeledField label="Primary developer" id={"owner-" + cluster.id}>
                <Select
                  options={assignableUserOptions}
                  value={currentOwner ? { label: currentOwner.displayName, value: currentOwner.accountId } : null}
                  onChange={(option) => {
                    setOwners((current) => ({ ...current, [cluster.id]: option?.value ?? "" }));
                  }}
                  placeholder={usersLoading ? "Loading assignable users" : "Select a developer"}
                  id={"owner-" + cluster.id}
                  isDisabled={usersLoading || assignableUsers.length === 0}
                  isSearchable
                />
              </LabeledField>
              {!currentOwner ? (
                <SectionMessage appearance="warning" title="Recommended owner is not currently selectable">
                  <Text>Refresh project access or choose another assignable developer before approving this cluster.</Text>
                </SectionMessage>
              ) : null}
              <LabeledField label="Engineering issue summary" id={"summary-" + cluster.id}>
                <Textfield
                  value={summaries[cluster.id] ?? issueSummaryFor(cluster)}
                  onChange={(event) => {
                    setSummaries((current) => ({ ...current, [cluster.id]: event.target.value }));
                  }}
                  maxLength={255}
                  id={"summary-" + cluster.id}
                />
              </LabeledField>
              {alreadySubmitted ? (
                <SectionMessage appearance="information" title="Approval already submitted">
                  <Text>This cluster already has an operation result from this analysis. Review that saved result below; it cannot be selected for another create.</Text>
                </SectionMessage>
              ) : null}
              <Inline space="space.100" shouldWrap>
                <Button
                  appearance="subtle"
                  onClick={() => setSelectedClusterId(cluster.id)}
                >
                  View team evidence
                </Button>
                <Button
                  appearance={selected ? "default" : "primary"}
                  isDisabled={!currentOwner || alreadySubmitted}
                  onClick={() => toggleApprovalSelection(cluster.id)}
                >
                  {alreadySubmitted ? "Already submitted" : selected ? "Remove from approval" : "Select for approval"}
                </Button>
              </Inline>
            </>
          ) : (
            <SectionMessage appearance="warning" title="No supported owner recommendation">
              <Text>
                {recommendation?.explanation || "No recommendation was returned for this cluster. The cluster cannot be approved until relevant assignment evidence is available."}
              </Text>
            </SectionMessage>
          )}
        </Stack>
      </Box>
    );
  }

  function renderTeamEvidence(cluster) {
    if (!cluster) return null;

    const developers = [...developerSummaries].sort((a, b) => {
      const countA = relatedIssueKeys(a, cluster.id).length;
      const countB = relatedIssueKeys(b, cluster.id).length;
      return countB - countA || (a.openAssignedIssueCount ?? 0) - (b.openAssignedIssueCount ?? 0);
    });

    return (
      <Box xcss={cardStyles}>
        <Stack space="space.150">
          <Heading size="medium">Team evidence for {cluster.title}</Heading>
          <Text color="color.text.subtle">
            Previous assignment history is evidence of involvement, not proof of expertise. Assigned-work counts are not availability or capacity.
          </Text>
          {developers.length ? (
            developers.map((developer) => (
              <EvidenceRow
                key={developer.accountId}
                developer={developer}
                clusterId={cluster.id}
                scopeLabel={engineeringProjectKey}
              />
            ))
          ) : (
            <Text>No developer history was returned for this analysis.</Text>
          )}
        </Stack>
      </Box>
    );
  }

  function renderAllocations() {
    const uncoveredClusters = clusters.filter(
      (cluster) => displayedCoverageStatus(cluster) === COVERAGE_STATUS.UNCOVERED
    );

    return (
      <Stack space="space.200">
        <Heading size="medium">Review allocations</Heading>
        <SectionMessage appearance="information" title="One cluster per approval">
          <Text>Select one cluster at a time. After its result is returned, you can approve a different cluster from this same analysis; earlier results stay available for review and recovery.</Text>
        </SectionMessage>
        {!analysisComplete ? (
          <SectionMessage appearance="warning" title="Allocation is disabled">
            <Text>Complete analysis coverage is required before uncovered clusters can receive owner recommendations. Any raw no-match result is shown as incomplete until coverage is complete.</Text>
          </SectionMessage>
        ) : null}
        {usersError ? (
          <SectionMessage appearance="error" title="Assignable users could not be loaded">
            <Text>{usersError}</Text>
          </SectionMessage>
        ) : null}
        {usersLoading ? (
          <Inline alignBlock="center" space="space.100">
            <Spinner label="Loading assignable developers" />
            <Text>Loading users assignable in {engineeringProjectKey}.</Text>
          </Inline>
        ) : null}
        {usersTruncated || userWarnings.length ? (
          <SectionMessage appearance="warning" title={usersTruncated ? "Assignable developer list is incomplete" : "Assignable user lookup warning"}>
            <Stack space="space.050">
              {usersTruncated ? (
                <Text>Jira reached the user lookup limit. The displayed developers are not exhaustive, so absence from this list does not mean a person is not assignable.</Text>
              ) : null}
              {userWarnings.map((warning, index) => (
                <Text key={index}>{typeof warning === "string" ? warning : JSON.stringify(warning)}</Text>
              ))}
            </Stack>
          </SectionMessage>
        ) : null}
        {!usersLoading && !usersError && engineeringProjectKey && !assignableUsers.length ? (
          <SectionMessage appearance="warning" title="No assignable developers found">
            <Text>No active users were returned as assignable in the selected engineering project.</Text>
          </SectionMessage>
        ) : null}
        {!uncoveredClusters.length ? (
          <Box xcss={subtleCardStyles}>
            <Text>No uncovered recurring clusters are available for allocation.</Text>
          </Box>
        ) : (
          <Stack space="space.150">
            {uncoveredClusters.map(renderAllocationCard)}
          </Stack>
        )}
        {selectedCluster && displayedCoverageStatus(selectedCluster) === COVERAGE_STATUS.UNCOVERED
          ? renderTeamEvidence(selectedCluster)
          : null}
        <Inline spread="space-between">
          <Button onClick={() => setStage(1)}>Back to clusters</Button>
          <Button
            appearance="primary"
            onClick={() => setStage(3)}
            isDisabled={!selectedApprovalClusters.length || !analysis?.coverage?.analysisComplete}
          >
            Review selected changes ({selectedApprovalClusters.length})
          </Button>
        </Inline>
      </Stack>
    );
  }

  function renderExecutionPack(cluster) {
    const accountId = selectedOwner(cluster);
    const owner = assignableUsers.find((user) => user.accountId === accountId) ??
      recommendationsByCluster[cluster.id]?.chosenDeveloper ??
      null;
    const summary = developerSummary(accountId);
    const items = buildExecutionPackPreview(
      cluster,
      owner,
      summary,
      analysis,
      recommendationsByCluster[cluster.id]
    );

    return (
      <Box xcss={subtleCardStyles}>
        <Stack space="space.100">
          <Heading size="small">Execution pack preview</Heading>
          {items.map((item) => (
            <Stack space="space.025" key={item.title}>
              <Text as="strong">{item.title}</Text>
              <Text>{item.value}</Text>
            </Stack>
          ))}
        </Stack>
      </Box>
    );
  }

  function renderApprovalResults(approvalView, runIndex) {
    if (!approvalView) return null;
    const createdResults = approvalView.operations;
    const failedResults = approvalView.failures;
    const hasRetryableFailures = approvalView.canRetry;
    const otherFailures = failedResults.filter((failure) =>
      failure.stage !== "assign" &&
      failure.stage !== "link" &&
      failure.stage !== "intent" &&
      failure.stage !== "reconcile"
    );
    const reconciliationFailures = failedResults.filter((failure) => failure.stage === "reconcile");

    return (
      <Stack space="space.150">
        <Heading size="medium">Jira operation results · approval {runIndex + 1}</Heading>
        {approvalView.activePending.length ? (
          <SectionMessage appearance="warning" title="Another approval is already processing">
            <Stack space="space.050">
              {approvalView.activePending.map((pending) => (
                <Text key={pending.clusterId}>
                  {pending.clusterId}: the approval is reserved or in progress. This request did not start a second Jira write.
                </Text>
              ))}
              <Text>Wait for the active operation to finish before trying again. Its saved approval details remain in effect.</Text>
            </Stack>
          </SectionMessage>
        ) : null}
        {approvalView.conflicts.map((conflict) => {
          const fields = getIntentConflictFields(conflict);
          const displayValue = (field, value) => {
            if (value === null || value === undefined || value === "") return "Not available";
            if (field.key === "assigneeAccountId") {
              return developerName(assignableUsers, value) + " (" + value + ")";
            }
            if (field.key === "customerIssueKeys") return listText(value);
            return String(value);
          };

          return (
            <SectionMessage appearance="warning" title="Approval intent conflict" key={conflict.clusterId}>
              <Stack space="space.050">
                <Text>{conflict.message || "An earlier approval for this cluster has a different saved intent."}</Text>
                <Text>The existing approval remains authoritative. The newly submitted values were not applied.</Text>
                {fields.map((field) => (
                  <Box key={field.key} xcss={subtleCardStyles}>
                    <Stack space="space.025">
                      <Text as="strong">{field.label}</Text>
                      <Text>Saved: {displayValue(field, field.existingValue)}</Text>
                      <Text>Submitted: {displayValue(field, field.submittedValue)}</Text>
                    </Stack>
                  </Box>
                ))}
                {conflict.existingIssueKey ? <Text>Existing Jira issue: {conflict.existingIssueKey}</Text> : null}
                <Text>Review the saved values before continuing. This response does not apply the newly submitted selection.</Text>
              </Stack>
            </SectionMessage>
          );
        })}
        {approvalView.reconciliationRequired.map((operation) => {
          const duplicateMarker = operation.code === "jira_duplicate_marker";
          const emptyMarkerSearch = operation.code === "jira_marker_not_visible";
          const title = duplicateMarker
            ? "Duplicate marker requires manual inspection"
            : emptyMarkerSearch
              ? "Marker search is inconclusive"
              : "Create outcome requires reconciliation";
          const guidance = duplicateMarker
            ? "Multiple Jira issues were found with the same idempotency marker. Inspect the matching issues manually and determine which issue represents this operation. Do not create another issue."
            : emptyMarkerSearch
              ? "The marker search returned no visible match. Jira search visibility can lag behind creation, so an empty result is inconclusive and does not prove that the issue was not created. Do not create another issue."
              : "The original create outcome cannot be confirmed. Reconcile the saved operation and Jira state before taking further action. Do not create another issue.";
          return (
            <SectionMessage appearance="error" title={title} key={operation.clusterId}>
              <Stack space="space.050">
                {operation.message ? <Text>{operation.message}</Text> : null}
                <Text>{guidance}</Text>
                {operation.code ? <Text>Reference: {operation.code}</Text> : null}
              </Stack>
            </SectionMessage>
          );
        })}
        {createdResults.map((operation) => {
          const item = operation.item;
          const assignmentFailure = operation.failures.find((failure) => failure.stage === "assign");
          const assignment = item.assignment?.result ?? item.assignment;
          const assignmentFailed = Boolean(assignmentFailure) || assignment?.success === false;
          const assignmentPending = !assignmentFailed && assignment?.success !== true;
          const issueCreationLabel = operation.creation === "created"
            ? "New issue created"
            : operation.creation === "reused"
              ? "Existing issue reused"
              : operation.creation === "reconciliation_required"
                ? "Creation outcome uncertain"
                : "Issue key returned";
          const operationStateLabel = operation.state === "already_processed"
            ? "Already processed"
            : operation.state === "completed"
              ? "Completed"
              : operation.state === "processing"
                ? "Processing"
                : operation.state === "reconciliation_required"
                  ? "Reconciliation required"
                  : "Needs recovery";

          return (
            <Box xcss={cardStyles} key={item.clusterId}>
              <Stack space="space.100">
                <Inline alignBlock="center" space="space.100" shouldWrap>
                  <Lozenge appearance={creationBadgeAppearance(operation.creation)}>
                    {issueCreationLabel}
                  </Lozenge>
                  <Lozenge appearance={operation.state === "completed" || operation.state === "already_processed" ? "success" : "warning"}>
                    {operationStateLabel}
                  </Lozenge>
                  <Heading size="small">{item.issueKey}</Heading>
                </Inline>
                {item.issueUrl ? <Link href={item.issueUrl} openNewTab>Open {item.issueKey}</Link> : null}
                {operation.alreadyProcessed ? (
                  <Text>This cluster's approval had already completed. The resolver returned the saved result without starting new Jira writes.</Text>
                ) : null}
                {operation.active ? (
                  <SectionMessage appearance="warning" title="Approval still processing">
                    <Text>{operation.pending?.note || "An approval for this cluster is already in progress."}</Text>
                  </SectionMessage>
                ) : null}
                {assignmentFailed ? (
                  <SectionMessage appearance="error" title="Assignment failed">
                    <Text>{assignmentFailure?.message || assignment?.message || assignmentFailure?.code || assignment?.code || "Jira did not confirm the selected owner."}</Text>
                  </SectionMessage>
                ) : assignment?.success === true ? (
                  <Text>Assigned to: {developerName(assignableUsers, item.assigneeAccountId || assignment.assigneeAccountId)}</Text>
                ) : (
                  <SectionMessage appearance="warning" title="Assignment not confirmed">
                    <Text>{assignmentPending ? "The assignment stage is still pending or has not returned a result." : "The resolver did not confirm an assignee."}</Text>
                  </SectionMessage>
                )}
                {toArray(item.linkedCustomerIssueKeys).length ? (
                  <Text>Customer issues linked: {listText(item.linkedCustomerIssueKeys)}</Text>
                ) : item.links?.status === "in_progress" || item.links?.status === "pending" ? (
                  <Text color="color.text.subtle">Customer issue linking is still pending; no successful links are confirmed yet.</Text>
                ) : (
                  <Text color="color.text.subtle">No successful customer issue links were returned.</Text>
                )}
                {operation.linkFailures.length ? (
                  <SectionMessage appearance="warning" title="Some customer issue links failed">
                    <Text>{operation.linkFailures.map(failedLinkText).join("; ")}</Text>
                  </SectionMessage>
                ) : null}
              </Stack>
            </Box>
          );
        })}
        {approvalView.pendingWithoutIssue.map((pending) => {
          const isReconciling = approvalView.reconciliationRequired.some((item) => item.clusterId === pending.clusterId);
          if (isReconciling) return null;
          return (
            <Box xcss={cardStyles} key={pending.clusterId}>
              <Stack space="space.050">
                <Inline alignBlock="center" space="space.100">
                  <Lozenge appearance="warning">
                    {approvalView.activePending.includes(pending) ? "Processing" : "Pending recovery"}
                  </Lozenge>
                  <Heading size="small">{pending.clusterId}</Heading>
                </Inline>
                <Text>Status: {pending.status || "not reported"}</Text>
                {pending.note ? <Text>{pending.note}</Text> : null}
                {pending.leaseExpiresAt ? <Text color="color.text.subtle">Reservation expiry: {formatDate(pending.leaseExpiresAt)}</Text> : null}
                {pending.creation?.status === "failed" &&
                pending.creation.outcomeUnknown === false &&
                pending.creation.reconciliationRequired === false &&
                pending.creation.code !== "jira_duplicate_marker" ? (
                  <Text>Jira confirmed that issue creation failed. After correcting the reported problem, retrying this saved approval is safe.</Text>
                ) : !approvalView.activePending.includes(pending) ? (
                  <Text>There is no confirmed Jira issue key for this operation. Check Jira before submitting another approval.</Text>
                ) : null}
              </Stack>
            </Box>
          );
        })}
        {approvalView.malformedCreatedResults ? (
          <SectionMessage appearance="error" title="Incomplete issue result">
            <Text>{approvalView.malformedCreatedResults} created-result entr{approvalView.malformedCreatedResults === 1 ? "y is" : "ies are"} missing a Jira issue key and cannot be shown as a completed issue.</Text>
          </SectionMessage>
        ) : null}
        {otherFailures.map((failure, index) => (
          <SectionMessage
            appearance="error"
            title={
              failure.stage === "create"
                ? "Issue creation was not confirmed"
                : failure.stage === "recovery"
                  ? "Approval recovery needs review"
                  : "Operation failed: " + (failure.stage || "unknown stage")
            }
            key={(failure.clusterId || "unknown") + "-" + (failure.stage || "unknown") + "-" + index}
          >
            <Text>Cluster: {failure.clusterId}</Text>
            <Text>{failure.message || failure.code || "The operation failed without additional details."}</Text>
            {failure.stage === "create" ? (
              <Text>Verify Jira for the idempotency marker before submitting another approval. An automatic create retry is not offered.</Text>
            ) : null}
            {failure.stage === "recovery" ? (
              <Text>Review the saved operation and Jira state before retrying. An ordinary automatic retry is not offered for a recovery failure.</Text>
            ) : null}
          </SectionMessage>
        ))}
        {!createdResults.length && !failedResults.length && !approvalView.pending.length && !approvalView.conflicts.length ? (
          <SectionMessage appearance="warning" title="No operation result was returned">
            <Text>The resolver returned no created issue, pending operation or failure. Check the Jira project before submitting another approval.</Text>
          </SectionMessage>
        ) : null}
        {hasRetryableFailures && approvalRuns[runIndex]?.payload ? (
          <Button appearance="primary" onClick={() => retryIncompleteOperations(runIndex)} isDisabled={approvalLoading || approvalView.activePending.length > 0 || approvalView.reconciliationRequired.length > 0 || approvalView.conflicts.length > 0}>
            Retry unfinished operations
          </Button>
        ) : null}
      </Stack>
    );
  }

  function renderConfirmation() {
    const validationError = validateReview();
    const selectedTicketCount = selectedApprovalClusters.reduce(
      (count, cluster) => count + toArray(cluster.customerIssueKeys).length,
      0
    );

    return (
      <Stack space="space.200">
        <Heading size="medium">Confirm Jira changes</Heading>
        {!approvalRuns.length ? (
          <SectionMessage appearance="warning" title="No Jira changes have been made yet">
            <Text>
              Review the issue, assignee, linked customer tickets and execution pack. Jira writes happen only after you select Create and assign below.
            </Text>
          </SectionMessage>
        ) : selectedApprovalClusters.length ? (
          <SectionMessage appearance="information" title="Earlier approval results are retained">
            <Text>This approval covers only the currently selected cluster. Previous operation results remain below, with their own recovery actions.</Text>
          </SectionMessage>
        ) : (
          <SectionMessage appearance="information" title="Previous approval results are retained">
            <Text>To approve another cluster, return to allocations and select a different cluster from this same analysis. Clusters with an existing operation response cannot be submitted again.</Text>
          </SectionMessage>
        )}
        {approvalError ? (
          <SectionMessage appearance="error" title="Approval could not be completed">
            <Text>{approvalError}</Text>
          </SectionMessage>
        ) : null}

        <Box xcss={cardStyles}>
          <Stack space="space.150">
            <Heading size="small">Write configuration</Heading>
            <Text>Target project: {engineeringProjectName}</Text>
            {engineeringProjectKey && creationMetadataLoading ? (
              <Inline alignBlock="center" space="space.100">
                <Spinner label="Loading Jira creation options" />
                <Text>Loading issue types and link types for {engineeringProjectKey}.</Text>
              </Inline>
            ) : null}
            {creationMetadataError ? (
              <SectionMessage appearance="error" title="Jira creation options could not be loaded">
                <Text>{creationMetadataError}</Text>
              </SectionMessage>
            ) : null}
            {creationMetadataCurrent && !issueTypeOptions.length ? (
              <SectionMessage appearance="warning" title="No issue types are available">
                <Text>Jira did not return an issue type available for creation in this project. Approval is disabled.</Text>
              </SectionMessage>
            ) : null}
            {creationMetadataCurrent && !linkTypeOptions.length ? (
              <SectionMessage appearance="warning" title="No link types are configured">
                <Text>Jira did not return a configured link type. Approval is disabled.</Text>
              </SectionMessage>
            ) : null}
            {creationMetadata.truncated || creationMetadata.warnings.length ? (
              <SectionMessage
                appearance="warning"
                title={creationMetadata.truncated ? "Jira issue type options are incomplete" : "Jira creation metadata warning"}
              >
                <Stack space="space.050">
                  {creationMetadata.truncated ? (
                    <Text>Jira limited the issue type results. Refresh project metadata before approving changes.</Text>
                  ) : null}
                  {creationMetadata.warnings.map((warning, index) => (
                    <Text key={index}>{typeof warning === "string" ? warning : JSON.stringify(warning)}</Text>
                  ))}
                </Stack>
              </SectionMessage>
            ) : null}
            <Stack space="space.050">
              <Label labelFor="jira-issue-type">Jira issue type</Label>
              <Select
                id="jira-issue-type"
                options={issueTypeOptions}
                value={issueTypeOptions.find((option) => option.value === issueTypeId) ?? null}
                onChange={(option) => setIssueTypeId(option?.value ?? "")}
                placeholder={creationMetadataLoading ? "Loading issue types" : "Select an issue type"}
                isDisabled={!creationMetadataCurrent || !issueTypeOptions.length || creationMetadata.truncated || approvalLoading}
                isSearchable
              />
              <Text color="color.text.subtle">Only issue types available for creation in the selected engineering project are shown.</Text>
            </Stack>
            <Stack space="space.050">
              <Label labelFor="jira-link-type">Jira issue link type</Label>
              <Select
                id="jira-link-type"
                options={linkTypeOptions}
                value={linkTypeOptions.find((option) => option.value === linkTypeName) ?? null}
                onChange={(option) => setLinkTypeName(option?.value ?? "")}
                placeholder={creationMetadataLoading ? "Loading link types" : "Select a link type"}
                isDisabled={!creationMetadataCurrent || !linkTypeOptions.length || approvalLoading}
                isSearchable={false}
              />
              <Text color="color.text.subtle">The selected relationship records a Jira link; it does not imply resolution.</Text>
            </Stack>
          </Stack>
        </Box>

        {!selectedApprovalClusters.length ? (
          <Box xcss={subtleCardStyles}>
            <Text>No clusters are selected for approval. Return to allocations and select at least one supported recommendation.</Text>
          </Box>
        ) : (
          <Stack space="space.200">
            <Heading size="small">
              Create one engineering issue and link {selectedTicketCount} customer ticket{selectedTicketCount === 1 ? "" : "s"}
            </Heading>
            {selectedApprovalClusters.map((cluster) => {
              const accountId = selectedOwner(cluster);
              const owner = assignableUsers.find((user) => user.accountId === accountId);
              const recommendation = recommendationsByCluster[cluster.id];

              return (
                <Box xcss={cardStyles} key={cluster.id}>
                  <Stack space="space.150">
                    <Heading size="small">{(summaries[cluster.id] ?? issueSummaryFor(cluster)) || "No summary entered"}</Heading>
                    <Text>Project: {engineeringProjectName}</Text>
                    <Text>Assignee: {owner?.displayName || "No assignable user selected"}</Text>
                    <Text>Customer issues to link: {listText(cluster.customerIssueKeys)}</Text>
                    <Text color="color.text.subtle">Original recommendation: {recommendation?.explanation || "No explanation returned."}</Text>
                    {renderExecutionPack(cluster)}
                  </Stack>
                </Box>
              );
            })}
          </Stack>
        )}

        {validationError && selectedApprovalClusters.length ? (
          <SectionMessage appearance="information" title="Complete the review to continue">
            <Text>{validationError}</Text>
          </SectionMessage>
        ) : null}
        {approvalResult ? (
          <SectionMessage appearance="information" title="Approval has been submitted">
            <Text>Review the operation results below. Use the retry action only for operations reported as incomplete.</Text>
          </SectionMessage>
        ) : null}
        <Inline spread="space-between">
          <Button onClick={() => setStage(2)} isDisabled={approvalLoading}>Back to allocations</Button>
          <Button
            appearance="primary"
            onClick={confirmApproval}
            isDisabled={approvalLoading || Boolean(validationError)}
          >
            {approvalLoading ? "Creating Jira issue" : "Create and assign one issue"}
          </Button>
        </Inline>
        {approvalLoading ? (
          <Inline alignBlock="center" space="space.100">
            <Spinner label="Submitting Jira changes" />
            <Text>Creating one issue, assigning its owner and linking customer tickets.</Text>
          </Inline>
        ) : null}
        {approvalRunViews.map((run) => renderApprovalResults(run.view, run.index))}
      </Stack>
    );
  }

  function renderCurrentStage() {
    switch (stage) {
      case 1:
        return renderClusters();
      case 2:
        return renderAllocations();
      case 3:
        return renderConfirmation();
      default:
        return renderOverview();
    }
  }

  return (
    <Box xcss={pageStyles}>
      <Stack space="space.300">
        <Stack space="space.050">
          <Heading size="xlarge">Engineering Flow Orchestrator</Heading>
          <Text color="color.text.subtle">
            Review recurring customer problems, inspect engineering evidence and approve work for uncovered clusters.
          </Text>
        </Stack>
        {renderStepNavigation()}
        {analysis && stage > 0 ? (
          <Inline space="space.150" shouldWrap>
            <Text color="color.text.subtle">Customer project: {customerProjectName}</Text>
            <Text color="color.text.subtle">Engineering project: {engineeringProjectName}</Text>
            <Text color="color.text.subtle">Lookback: {analysis.scope?.lookbackDays ?? lookbackDays} days</Text>
          </Inline>
        ) : null}
        {renderCurrentStage()}
      </Stack>
    </Box>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
