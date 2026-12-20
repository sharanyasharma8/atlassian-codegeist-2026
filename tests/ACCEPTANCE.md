# End-to-end acceptance checklist

Use this checklist on the installed Forge app. The automated fixture tests do not replace these checks.

## Data retrieval

- [ ] Customer issues are retrieved from the selected customer project.
- [ ] Engineering issues are retrieved from the selected engineering project.
- [ ] The configured analysis periods are visible.
- [ ] Pagination is handled within the configured limits.
- [ ] Restricted issues are not exposed.
- [ ] Empty search results have a useful empty state.
- [ ] Truncated or failed retrieval is shown as incomplete, not as exhaustive no-match data.
- [ ] The dashboard request rejects empty or duplicate project selections and invalid lookback values.

## Clustering and matching

- [ ] Similar customer reports are grouped.
- [ ] Every cluster has a representative issue.
- [ ] Every cluster has an explanation.
- [ ] Ambiguous examples are not forced into an unrelated cluster.
- [ ] Confirmed Jira links are displayed separately.
- [ ] Text-based possible matches are displayed separately.
- [ ] No-match wording refers only to the analyzed data.

## Developer recommendations

- [ ] Historical assignment evidence shows issue keys and dates.
- [ ] Generic changelog authors are not treated as assignees.
- [ ] Current assigned-work counts show their project scope.
- [ ] Overdue counts exclude resolved issues.
- [ ] Recommendations include evidence.
- [ ] Only users assignable in the selected target project are offered.
- [ ] Recommendations are withheld when relevant source retrieval is incomplete.
- [ ] Developers with missing history are handled honestly.
- [ ] Manager can change the recommended owner.
- [ ] Multiple clusters are considered in one allocation run.

## Approval and writes

- [ ] Running analysis makes no Jira writes.
- [ ] Opening the issue preview makes no Jira writes.
- [ ] Editing the owner makes no Jira writes.
- [ ] Cancelling the preview makes no Jira writes.
- [ ] Explicit approval creates one issue for the selected cluster.
- [ ] The selected owner is assigned.
- [ ] Supporting customer issues are linked.
- [ ] The execution pack is present.
- [ ] Failed create, assign and link operations are reported accurately.
- [ ] Retrying a partial link failure does not create another issue.
- [ ] Repeating a successful confirmation does not create a duplicate issue.
- [ ] Approval is rejected for a cluster that is not uncovered, is incomplete or lacks supported recommendation evidence.
- [ ] Approval is rejected when the analysis snapshot belongs to another user or site or has expired.
- [ ] Retrying an uncertain create checks the idempotency marker before creating another issue.

## Judge installation

- [ ] Production deployment completed.
- [ ] Sharing enabled.
- [ ] Installation link works on a site outside the contributor's development site.
- [ ] Site administrator can install the app.
- [ ] Engineering Flow Orchestrator appears in Jira global navigation.
- [ ] The global page opens without requiring a project-specific installation context.
- [ ] Required permissions are explained.
- [ ] Sample data or prepared-site instructions are tested.
- [ ] README and judge setup match the final application.

## Demo recording

- [ ] Live Jira read is visible.
- [ ] Confirmed, possible and no-match states are visible.
- [ ] Developer assignment evidence is visible.
- [ ] Workload indicators are presented as raw assigned-work data.
- [ ] Manager changes a recommendation.
- [ ] Manager explicitly approves the issue creation.
- [ ] Created issue is opened and inspected.
- [ ] Supporting customer issue links are shown.
- [ ] Public YouTube video is shorter than five minutes.
