import api from "@forge/api";
import { createJiraAdapter } from "./adapter-core.mjs";

// Project issue types are looked up against the selected target project.
// Jira reads and writes run as the current user so Jira project permissions
// and issue-level security remain in effect.
const adapter = createJiraAdapter((path, options) =>
  api.asUser().requestJira(path, options)
);

export const {
  checkEngineeringIssueVisibility,
  listProjects,
  listAssignableUsers,
  listIssueTypes,
  listIssueLinkTypes,
  fetchDashboardIssues,
  reconcileEngineeringIssue,
  createEngineeringIssue,
  assignIssue,
  linkCustomerIssues
} = adapter;