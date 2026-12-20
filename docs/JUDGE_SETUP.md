# Judge setup

## Current availability

The Forge app is registered and managed through the Codegeist 2026 developer space. The original Forge CLI scaffold is a local project, and its exact source directory is not available in this repository. The repository does not yet contain a verified root manifest.yml, package.json and lockfile integrated with the current source. Forge deployment and Jira-site installation have not been verified, and a working judge installation link is not yet available.

This is a repository integration and verification gap. It does not imply that an app has never been registered. Recover and integrate the original scaffold while preserving its app ID, dependency versions and modules. Do not register or generate a replacement app.

## Required Forge configuration

Recover the original local Forge CLI scaffold for the registered app. Its exact directory is not available in this repository. Preserve its actual app ID, package versions and module structure when integrating it into this repository.

The final manifest must include:

- A Jira global page module and the resolver function used by the frontend.
- The Forge Node.js runtime set to nodejs26.x.
- Jira scopes required by the code: read:jira-work, write:jira-work and read:jira-user.
- The storage:app scope required by @forge/kvs.
- A Custom Entity Store definition named `efo-approval`, including the attributes and `leaseExpiresAt` index in [Approval reservation storage](APPROVAL_STORAGE.md). The identifier must match the resolver constant exactly.

Use the dependencies and versions established by the generated scaffold and source imports. Do not invent an app ID, generate a replacement manifest or overwrite the existing scaffold to apply the storage configuration.

Before deployment, validate the manifest and dependencies with the Forge CLI. Deploy to a test environment and install the app on a Jira Cloud test site. The actual entity registration, storage transactions and required Jira permissions must be checked on that site.

## Jira test-site requirements

Use a dedicated Jira Cloud test site with synthetic records. The repository fixtures are not automatically imported into Jira. Prepare customer-facing and engineering projects with examples of:

- A confirmed Jira issue relationship.
- A possible text match without a Jira link.
- A cluster with no qualifying engineering match in the selected data.
- Historical assignee changes.
- Current unresolved and overdue assigned work.
- A user who can be assigned in the target engineering project.

The installing user must be a Jira site administrator. The user running analysis needs Browse Projects access and issue-level security access to the selected records. The user approving work needs Create Issues, Assign Issues and Link Issues permissions as applicable. Issue linking must be enabled on the Jira site.

The app uses the current user's Jira permission context. It must not expose issues that the user cannot browse.

## Judge acceptance path

After the app has been deployed and installed:

1. Open Engineering Flow Orchestrator from Jira global navigation.
2. Select the prepared customer-facing and engineering projects and run an analysis.
3. Inspect a confirmed link, a possible match and a no-match result.
4. Open a cluster and inspect its issue keys and explanation.
5. Review historical assignee evidence and raw assigned-work indicators.
6. Change the suggested owner for an uncovered cluster.
7. Review the issue preview and execution pack.
8. Approve the operation and inspect the created Jira issue, assignee and customer issue links.
9. Retry a controlled partial failure and verify that completed stages are not repeated.

A successful demo must use live Jira reads and a manager-approved Jira write. A fixture-only run, unit test or video of precomputed results does not prove live acceptance.

## Status to publish only after verification

- Forge deployment: not verified.
- Jira installation: not verified.
- Live project reads: not verified.
- Live issue creation, assignment and linking: not verified.
- Reservation recovery against Forge Custom Entity Store: not verified.
- Judge installation link: unavailable.
- Prepared Jira data procedure: not verified.
- Public demo video: not available.

Update this section with the actual environment, installation link and observed acceptance results after the steps above have passed. Do not replace an unverified item with an assumption.

## Submission requirements

The official Codegeist 2026 submission also requires a working Forge installation link for judges, a public YouTube demonstration video under five minutes, a project description, an explanation of the Forge technology requirement, a category selection and any applicable bonus-prize write-up. The submission must include detailed judge setup and configuration instructions. See [the submission checklist](SUBMISSION_CHECKLIST.md) and the [official rules](https://codegeist2026.devpost.com/rules). The repository currently has no verified installation link or public demo video.

## References

- [Codegeist 2026 official rules](https://codegeist2026.devpost.com/rules)
- [Forge manifest reference](https://developer.atlassian.com/platform/forge/manifest-reference/)
- [Forge Custom Entity Store manifest](https://developer.atlassian.com/platform/forge/storage-reference/entities-manifest/)
- [Custom Entity Store transactions](https://developer.atlassian.com/platform/forge/storage-reference/entities-transactions/)
- [Forge app distribution](https://developer.atlassian.com/platform/forge/distribute-your-apps/)
- [Jira enhanced JQL search](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/)
- [Jira issue links](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-links/)
