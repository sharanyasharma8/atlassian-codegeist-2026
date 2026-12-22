# Privacy Policy

**Effective date:** December 22, 2026

Engineering Flow Orchestrator (EFO) is an independently developed Jira application operated by its individual developer.

## Information processed

EFO accesses Jira information needed to provide its functionality. Depending on the projects selected and the permissions of the signed-in Jira user, this may include:

- Jira site, project and issue identifiers.
- Issue keys, summaries, descriptions and issue relationships.
- Issue assignment history and relevant changelog information.
- Jira user account identifiers and display names.
- Unresolved and overdue assigned-work indicators.
- Information about engineering issues created through manager-approved actions.

EFO does not bypass Jira project permissions or issue-level security. The records available to the application are limited by the permissions and visibility of the user operating it.

## Purposes of processing

EFO processes this information to group recurring customer issues, identify possible engineering matches, inspect historical assignment evidence, calculate recorded-work indicators, and support manager-approved engineering work.

Analysis and recommendations do not themselves create or modify Jira issues. Engineering issue creation, assignment and linking require an explicit manager approval.

## Storage and retention

EFO runs on Atlassian Forge and uses Forge-hosted storage.

Analysis snapshots are scoped to the relevant Jira site and signed-in user. They are configured with a 30-minute time to live and may contain the analysis results and supporting issue information required to validate a later manager approval.

Completed approval records may contain operation details, Jira issue identifiers, assignment results, link results and user identifiers. The application is designed to retain detailed completed approval records for 90 days after completion and then compact them into minimal deduplication records containing a cryptographic operation hash and completion metadata.

Incomplete operations may retain information needed to safely reconcile or resume the approved operation. Jira issues created by EFO remain in the relevant Jira site and are subject to that site's retention and deletion controls.

The 90-day application retention behavior is an implementation policy. Site owners should assess and approve whether that period is appropriate for their use of the app.

## Data sharing and service providers

EFO uses Atlassian Forge and Jira services to run and access Jira data. The application code does not intentionally transmit Jira issue data to external AI providers or external analytics services.

Atlassian processes data as part of providing its platform services. Use of Atlassian products is also subject to Atlassian's own privacy terms and policies.

## Security

EFO uses Forge-hosted storage and validates the manager-approved operation and Jira visibility before returning saved operation details. Access to Jira information and the ability to create, assign or link issues remain subject to Jira permissions.

No application or storage system can guarantee absolute security. Users should avoid placing information in Jira that they are not authorised to share with the relevant site and app administrators.

## User and privacy enquiries

For questions or requests concerning information processed by EFO, contact the application developer through the public project support page:

https://github.com/sharanyasharma8/atlassian-codegeist-2026/issues

Do not post confidential Jira content, credentials or personal information in public GitHub issues.

## Changes to this policy

This policy may be updated when the application or its data-handling practices change. The effective date above will be updated when material revisions are made.
