import { existsSync, readFileSync } from "node:fs";
import { parse } from "yaml";

const fail = [];
const manifest = parse(readFileSync("manifest.yml", "utf8"));

function requireValue(condition, message) {
  if (!condition) fail.push(message);
}

const expectedAppId = "ari:cloud:ecosystem::app/ed3a0350-dd58-41c3-83cc-bcb94700a564";
const expectedScopes = [
  "read:jira-work",
  "write:jira-work",
  "read:jira-user",
  "storage:app"
];

requireValue(manifest.app?.id === expectedAppId, "manifest must preserve the registered Codegeist App ID");
requireValue(manifest.app?.runtime?.name === "nodejs26.x", "app runtime must be nodejs26.x");
requireValue(manifest.app?.runtime?.architecture === "arm64", "app runtime architecture must preserve arm64");
requireValue(manifest.app?.runtime?.memoryMB === 256, "app runtime memory must preserve 256 MB");

const pages = manifest.modules?.["jira:globalPage"] ?? [];
requireValue(Array.isArray(pages) && pages.length === 1, "exactly one jira:globalPage module is required");
const page = pages[0] ?? {};
requireValue(page.key === "engineering-flow-orchestrator-global-page", "Jira global page key is missing or incorrect");
requireValue(page.title === "Engineering Flow Orchestrator", "Jira global page title is missing or incorrect");
requireValue(page.render === "native", "Jira global page must use native UI Kit rendering");
requireValue(page.resource === "main", "Jira global page must reference the main frontend resource");

const resolverFunction = manifest.modules?.function?.find((item) => item.key === page.resolver?.function);
requireValue(Boolean(resolverFunction), "global page resolver must reference a declared function module");
requireValue(resolverFunction?.handler === "index.handler", "resolver function must point to index.handler");

const retentionFunction = manifest.modules?.function?.find((item) => item.key === "approval-retention");
requireValue(Boolean(retentionFunction), "approval retention function module is required");
requireValue(
  retentionFunction?.handler === "index.runApprovalRetention",
  "approval retention function must point to index.runApprovalRetention"
);
requireValue(
  retentionFunction?.timeoutSeconds === 900,
  "approval retention function timeoutSeconds must be 900"
);

const retentionTrigger = manifest.modules?.scheduledTrigger?.find(
  (item) => item.key === "approval-retention-daily"
);
requireValue(Boolean(retentionTrigger), "daily approval retention scheduled trigger is required");
requireValue(
  retentionTrigger?.function === "approval-retention" && retentionTrigger?.interval === "day",
  "daily approval retention trigger must map to approval-retention with interval day"
);

const resource = manifest.resources?.find((item) => item.key === page.resource);
requireValue(resource?.path === "src/frontend/index.jsx", "main resource must point to src/frontend/index.jsx");
requireValue(Boolean(resource?.path && existsSync(resource.path)), "frontend resource file must exist");

const scopes = manifest.permissions?.scopes ?? [];
for (const scope of expectedScopes) {
  requireValue(scopes.includes(scope), "required permission scope is missing: " + scope);
}

const approvalEntity = manifest.app?.storage?.entities?.find((entity) => entity.name === "efo-approval");
requireValue(Boolean(approvalEntity), "Custom Entity Store entity efo-approval is required");

const requiredAttributes = {
  schemaVersion: "integer",
  recordType: "string",
  operationHash: "string",
  cloudId: "string",
  clusterId: "string",
  analysisId: "string",
  targetProjectKey: "string",
  status: "string",
  reservationToken: "string",
  reservedByAccountId: "string",
  leaseExpiresAt: "float",
  createdAt: "string",
  updatedAt: "string",
  completedAt: "string",
  issueKey: "string",
  issueUrl: "string",
  intent: "any",
  creation: "any",
  assignment: "any",
  links: "any",
  lastError: "string"
};

for (const [attribute, type] of Object.entries(requiredAttributes)) {
  requireValue(
    approvalEntity?.attributes?.[attribute]?.type === type,
    "efo-approval attribute " + attribute + " must have type " + type
  );
}
requireValue(
  approvalEntity?.indexes?.includes("leaseExpiresAt"),
  "efo-approval must index leaseExpiresAt for conditional lease recovery"
);

const retentionIndex = approvalEntity?.indexes?.find(
  (index) => typeof index === "object" && index.name === "by-schema-status-completed-at"
);
requireValue(Boolean(retentionIndex), "efo-approval named retention index is required");
requireValue(
  JSON.stringify(retentionIndex?.partition) === JSON.stringify(["schemaVersion", "status"]),
  "by-schema-status-completed-at partition must be [schemaVersion, status]"
);
requireValue(
  JSON.stringify(retentionIndex?.range) === JSON.stringify(["completedAt"]),
  "by-schema-status-completed-at range must be [completedAt]"
);

for (const file of ["src/index.js", "src/resolvers/index.js", "src/resolvers/core.mjs", "src/jira/adapter.js", "src/frontend/index.jsx"]) {
  requireValue(existsSync(file), "required application file is missing: " + file);
}

const rootEntry = readFileSync("src/index.js", "utf8");
requireValue(
  /export\\s*\\{\\s*handler\\s*,\\s*runApprovalRetention\\s*\\}\\s*from\\s*["']\\.\\/resolvers\\/index\\.js["'];/u.test(rootEntry),
  "root src/index.js must export handler and runApprovalRetention from src/resolvers/index.js"
);
const resolverEntry = readFileSync("src/resolvers/index.js", "utf8");
requireValue(
  /export\\s+async\\s+function\\s+runApprovalRetention\\s*\\(/u.test(resolverEntry),
  "src/resolvers/index.js must export runApprovalRetention"
);

const ignoreFile = readFileSync(".gitignore", "utf8");
requireValue(ignoreFile.split(/\r?\n/u).includes(".forge/"), ".gitignore must exclude Forge local state");
requireValue(ignoreFile.split(/\r?\n/u).includes("node_modules/"), ".gitignore must exclude node_modules");

const deployWorkflowPath = ".github/workflows/forge-dev-deploy.yml";
requireValue(existsSync(deployWorkflowPath), "manual development deployment workflow is required");
if (existsSync(deployWorkflowPath)) {
  const deployWorkflow = parse(readFileSync(deployWorkflowPath, "utf8"));
  const trigger = deployWorkflow.on;
  requireValue(
    trigger && Object.keys(trigger).length === 1 && Boolean(trigger.workflow_dispatch),
    "Forge deployment workflow must be manually triggered only"
  );
  requireValue(
    deployWorkflow.permissions?.contents === "read",
    "development deployment workflow must use least-privilege contents: read permissions"
  );
  const inputs = deployWorkflow.on?.workflow_dispatch?.inputs ?? {};
  requireValue(
    inputs.jira_site?.required === true && inputs.jira_site?.type === "string",
    "manual deployment must require an explicit Jira development site"
  );
  const installAction = inputs.installation_action;
  requireValue(
    installAction?.required === true &&
      installAction?.type === "choice" &&
      ["install", "upgrade"].every((item) => installAction.options?.includes(item)),
    "manual deployment must distinguish first install from upgrade"
  );
  const authorization = inputs.confirm_authorized_nonprod;
  requireValue(
    authorization?.required === true &&
      authorization?.type === "boolean" &&
      authorization?.default === false,
    "manual deployment must require explicit non-production-site and scope authorization"
  );
  const jobs = Object.values(deployWorkflow.jobs ?? {});
  requireValue(jobs.length === 1, "development deploy workflow must have one controlled job");
  requireValue(
    jobs[0]?.if === "github.ref == 'refs/heads/main'",
    "development deploy job must run only from main after integration"
  );
  const deployJobSteps = jobs.flatMap((job) => job.steps ?? []);
  const deploySteps = deployJobSteps.map((step) => step.run ?? "").join("\n");
  const hasProtectedForgeCredentials = deployJobSteps.some((step) =>
    step.env?.FORGE_EMAIL === "${{ secrets.FORGE_EMAIL }}" &&
    step.env?.FORGE_API_TOKEN === "${{ secrets.FORGE_API_TOKEN }}"
  );
  requireValue(
    hasProtectedForgeCredentials,
    "development deployment must use protected Forge credential secrets"
  );
  requireValue(
    deploySteps.includes("npx --yes @forge/cli@16.2.0 lint --non-interactive"),
    "deployment workflow must run authenticated Forge CLI lint before deploy"
  );
  requireValue(
    deploySteps.includes("deploy --non-interactive --environment development"),
    "deployment workflow must explicitly target the development environment"
  );
  requireValue(
    deploySteps.includes("storage entities indexes list -e development"),
    "deployment workflow must verify Custom Entity Store index registration in development"
  );
  requireValue(
    deploySteps.includes("/efo-approval/ && /leaseExpiresAt/ && /ACTIVE/ { lease = 1 }") &&
      deploySteps.includes("/efo-approval/ && /by-schema-status-completed-at/ && /ACTIVE/ { retention = 1 }") &&
      deploySteps.includes("END { exit !(lease && retention) }"),
    "deployment workflow must wait until both efo-approval leaseExpiresAt and by-schema-status-completed-at indexes are ACTIVE"
  );
  requireValue(
    deploySteps.includes("--confirm-scopes"),
    "installation workflow must only auto-confirm scopes after explicit manual authorization"
  );
  requireValue(
    deploySteps.includes("--site \"$JIRA_SITE\"") &&
      deploySteps.includes("install list --non-interactive --environment development --json"),
    "installation must target the supplied Jira site and verify the development installation"
  );
  requireValue(
    deploySteps.includes("deploy list --non-interactive --environment development --json"),
    "deployment workflow must capture the development deployment record"
  );
  requireValue(
    !/--environment\s+(staging|production)|-e\s+(staging|production)/iu.test(deploySteps),
    "deployment workflow must not target staging or production"
  );
  requireValue(
    deployJobSteps.some((step) => step.uses === "actions/upload-artifact@v4"),
    "development deployment must retain its execution evidence artifact"
  );
  requireValue(
    deploySteps.includes("NOT VERIFIED") || deploySteps.includes("manual"),
    "automated deployment report must not claim that the Jira UI app launch was tested"
  );
}

const packageJson = JSON.parse(readFileSync("package.json", "utf8"));
for (const dependency of ["@forge/api", "@forge/bridge", "@forge/kvs", "@forge/react", "@forge/resolver", "react"]) {
  requireValue(Boolean(packageJson.dependencies?.[dependency]), "package.json is missing dependency " + dependency);
}

if (fail.length) {
  console.error("Forge manifest validation failed:");
  for (const message of fail) console.error("- " + message);
  process.exit(1);
}

console.log("Forge manifest structure is valid.");
console.log("Verified original App ID, Jira global page, resolver, frontend resource, Node 26 runtime, required scopes, approval entity attributes and indexes, daily retention trigger, and application source files.");
console.log("This structural check does not replace authenticated Forge CLI lint or deployment validation.");
