# Engineering Flow Orchestrator

Engineering Flow Orchestrator is a manager-facing Forge application in development. It is designed to turn recurring customer problems into explainable engineering work.

It analyzes selected customer-facing and engineering Jira projects, groups similar customer issues and checks whether each problem has a recorded engineering relationship or a possible text match.

For problem clusters without matching engineering work in the analyzed data, it uses relevant historical assignment records and current assigned-work indicators to recommend one primary developer. A manager can change the owner and approve the creation of one engineering issue for each selected cluster.

## Intended users

Engineering managers and technical leads who coordinate customer-facing problem resolution across support and engineering projects.

## Main workflow

1. Select the customer-facing and engineering projects.
2. Retrieve issues within the selected analysis periods.
3. Group similar customer issues and show the evidence behind each cluster.
4. Distinguish confirmed Jira relationships from possible text matches.
5. Identify clusters with no matching engineering work in the analyzed data.
6. Review historical assignment evidence and current assigned-work indicators.
7. Review and edit one recommended owner per uncovered cluster.
8. Approve issue creation.
9. Create, assign and link one engineering issue per approved cluster.
10. Add a structured execution pack to each created issue.

## Product accuracy

- A Jira issue link confirms a recorded relationship. It does not prove resolution.
- A text-similarity result is a possible match, not a confirmed relationship.
- No matching engineering work means no qualifying match was found in the selected projects and analysis period.
- Assignment history is evidence of previous involvement, not proof of expertise.
- Assigned-work counts are indicators of recorded work, not capacity or availability.
- Recommendations remain subject to manager review and approval.

## Architecture

The intended application uses an Atlassian Forge Jira global page and Jira Cloud REST APIs. The frontend calls the shared resolver API. Jira reads and writes run in the current user's permission context. The analysis path uses the same normalization, clustering, matching and recommendation functions for live Jira records and synthetic fixtures.

The shared resolver and payload contract is documented in [the implementation contract](https://github.com/sharanyasharma8/atlassian-codegeist-2026/blob/main/docs/IMPLEMENTATION_CONTRACT.md).

See [Architecture](docs/ARCHITECTURE.md) for the product data flow and evidence rules.

## Synthetic data

The synthetic Jira-shaped fixtures are in [fixtures](fixtures/README.md).

They cover:

- Recurring export timeout reports with a confirmed engineering relationship.
- Inventory synchronization reports with a possible engineering match.
- Delayed login-code reports with a possible engineering match.
- Payment retry reports with no current engineering match.
- Billing webhook reports with no current engineering match.
- Ambiguous and unrelated control issues.
- Historical assignment events.
- Different current unresolved and overdue assigned-work counts.

The expected labels are stored separately from the analysis inputs. They must not be loaded as application results.

## Testing

Run the analysis engine and fixture-integrity tests with Node's built-in test runner:

```bash
node --test src/engine/analysis.test.mjs tests/fixtures.test.mjs
```

The analysis-engine tests exercise clustering, match classification, historical assignment evidence, recommendations and assigned-work calculations against the synthetic fixtures. The fixture-integrity tests check issue relationships, ground-truth separation, synthetic user references, ADF descriptions and workload calculations.

The engine's normalized input contract and decision rules are documented in [src/engine/README.md](src/engine/README.md). The Jira adapter must convert Jira REST records into that contract.

The end-to-end application acceptance plan is in [docs/ACCEPTANCE_TESTS.md](docs/ACCEPTANCE_TESTS.md). It covers approval gating, partial write failures, duplicate confirmation and recovery. The resolver, adapter and approval handlers are integrated and covered by automated tests; the corresponding hosted Jira write-path scenarios still require an installed non-production app and live acceptance.

Do not interpret fixture and engine unit tests as proof that the full Forge application has passed installation or live Jira testing.

## Documentation

- [Architecture and data interpretation](docs/ARCHITECTURE.md)
- [Authoritative release ledger](docs/RELEASE_LEDGER.md)
- [Acceptance test plan](docs/ACCEPTANCE_TESTS.md)
- [Judging strategy](docs/JUDGING_STRATEGY.md)
- [End-to-end acceptance checklist](tests/ACCEPTANCE.md)
- [Judge setup instructions](docs/JUDGE_SETUP.md)
- [Demo storyboard](docs/DEMO_STORYBOARD.md)
- [Devpost submission copy](docs/SUBMISSION_COPY.md)

## Installation

A judge installation link has not been issued. The app still requires authenticated Forge CLI lint, an explicitly authorized non-production deployment, installation verification and external sharing before a judge link can be created.

See [Judge setup instructions](docs/JUDGE_SETUP.md) for test prerequisites and the live acceptance procedure.

## Limitations

- Similarity can produce false positives and false negatives.
- Similar descriptions do not prove a shared root cause.
- Recorded links do not prove that a problem is resolved.
- Assignment history does not prove expertise.
- Assigned-work counts do not prove availability.
- Results are limited to accessible issues in the selected projects and analysis periods.

## Integrated source and release status

**Release status: BLOCKED / NOT READY FOR JUDGE INSTALLATION.** Integrated source is on `main` at `0ff10f8e40983577faaabc104d51749fdb573457`. PRs #21, #28, #34, #32 and #23 are merged. This is an integrated source baseline, not proof of an installed or hosted release. The [release ledger](docs/RELEASE_LEDGER.md) is the authoritative source for merge lineage, exact CI event/SHA evidence and outstanding release gates.

### Integrated PR lineage

| PR | Scope | Source / merge commit |
|---|---|---|
| #21 | Resolver reservation, authorization and recovery | Merge commit `2e88302f9914f92aebc6a78c8e63c08e34c96f29` |
| #28 | Jira adapter hardening and bounded API audit | Source head `265e53e97afd612f7c3d3b96099cb5658dddb5e0`; merge commit `1010aa95d7beadd2e29c0cc17c52dfc21bdeb7c7` |
| #34 | Forge platform configuration and validation | Source head `8c44ef2393f782d7ff38a704a6a437939435bea7`; merge commit `c2ca230100d20c3764d8c9af7702e07b717b85c5` |
| #32 | Consolidated application workflow and judge documentation | Source head `3cd8dda435a2161afcac68435930a52a16d045e7`; merge commit `7b9156636aed28bee00edcc57a5aef28c9db0d23` |
| #23 | Frontend approval and recovery result states | Source head `a66aa5aca3c44b3502326bb37f415339f60e79d7`; merge commit / current main `0ff10f8e40983577faaabc104d51749fdb573457` |

### Automated evidence: keep the three scopes separate

Account 5 recorded **PASS — independent source/security review** on the exact PR #23 source head `a66aa5aca3c44b3502326bb37f415339f60e79d7` ([review](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/23#pullrequestreview-6443841173)), and separately recorded **SOURCE/SECURITY: PASS** on exact integrated main `0ff10f8e40983577faaabc104d51749fdb573457` ([main review](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/23#issuecomment-7918748593)). These are source-review verdicts, not deployment, hosted-acceptance or overall release approval.

| Evidence | Exact source | Result | What it proves |
|---|---|---|---|
| PR #23 Application run [50830609951](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830609951) | PR head `a66aa5aca3c44b3502326bb37f415339f60e79d7` | **176/176**, 0 failed, 0 skipped | Normal PR-event application/frontend checks. |
| PR-head strict integrated-release run [50831283165](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50831283165) | PR head `a66aa5aca3c44b3502326bb37f415339f60e79d7` | **176/176**, 0 failed, 0 skipped | Manual `workflow_dispatch` with `validation_mode=integrated-release`; required-file preflight, structural manifest validation, JSX build, ESLint/no-undef, syntax checks and all eight test groups passed. |
| PR #23 Forge platform run [50830610054](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50830610054) | PR head `a66aa5aca3c44b3502326bb37f415339f60e79d7` | **140/140**, 0 failed, 0 skipped | Locked platform dependency install and structural manifest validation. Authenticated Forge CLI lint was skipped. |
| Post-merge main Application run [50841256170](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50841256170) | Final main `0ff10f8e40983577faaabc104d51749fdb573457` | **176/176**, 0 failed, 0 skipped | Normal post-merge Application workflow on current main; not a strict dispatch. |

**Important distinction:** strict integrated-release validation passed on PR #23 head `a66aa5aca3c44b3502326bb37f415339f60e79d7`. It has **not** been run on current integrated main `0ff10f8e40983577faaabc104d51749fdb573457`, nor on the main SHA that will result after this documentation PR merges. Account 1 must supply the strict `workflow_dispatch` evidence for that resulting exact main SHA. The 176/176 normal main Application run and Account 5's source/security PASS are not substitutes for that strict run.

### Current release blockers

- [ ] Authenticated Forge CLI lint with protected Forge credentials.
- [ ] Strict `workflow_dispatch` integrated-release run on final main after this docs PR merges.
- [ ] Explicitly authorized deployment to a non-production Jira Cloud site.
- [ ] Both Custom Entity Store indexes (`leaseExpiresAt` and `by-schema-status-completed-at`) observed in **ACTIVE** state.
- [ ] Hosted Custom Entity Store reads/writes, conditional transactions, concurrency and persisted approval-state verification.
- [ ] Live Jira acceptance with two separate managers, including permission/redaction behavior, create/assign/link and recovery.
- [ ] A real scheduled retention-trigger execution and verification of persisted 90-day compaction/tombstones.
- [ ] Explicit project/data-owner approval for the 90-day detailed-record retention policy.
- [ ] An independently tested judge installation link created through Forge sharing.
- [ ] A public YouTube demo of the installed app, shorter than five minutes.
- [ ] Completed Devpost form and verified submission state.
- [ ] Manual Jira global-page launch verification after install.

Fixture tests, in-memory storage tests, adapter request harnesses, structural manifest validation and CI runs are automated software evidence. They are **not** hosted acceptance and must not be presented as live Jira behavior.

## Testing

The consolidated `.github/workflows/app-module-tests.yml` keeps the normal development/release distinction. In manual `workflow_dispatch` with `validation_mode=integrated-release`, missing required app/frontend/platform files fail preflight. Strict mode runs plain `npm ci`, `npm run validate:manifest`, `node --test scripts/validate-forge-manifest.test.mjs`, strict syntax checks, JSX bundling, mandatory ESLint/no-undef and all eight fixed application/frontend test groups. The workflow file and its required-file/test gates are unchanged by this documentation update.

A candidate-specific strict PR-event run is not a manual dispatch. Independent branch counts must not be added together. CI and source review are not live Forge/Jira acceptance.

## Architecture and evidence

The frontend invokes shared resolver functions for project selection, project-scoped creation metadata, dashboard analysis and manager approval. Jira REST requests execute in the current user's permission context. The analysis engine uses the same text normalization, clustering, matching and recommendation functions for fixture records and normalized Jira records.

The implementation contract is in [docs/IMPLEMENTATION_CONTRACT.md](docs/IMPLEMENTATION_CONTRACT.md). Data interpretation and implementation details are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Approval reservations are documented in [docs/APPROVAL_STORAGE.md](docs/APPROVAL_STORAGE.md).

## Judge materials

- [Judge setup and installation procedure](docs/JUDGE_SETUP.md)
- [Acceptance test plan](docs/ACCEPTANCE_TESTS.md)
- [End-to-end acceptance checklist](tests/ACCEPTANCE.md)
- [Demo storyboard](docs/DEMO_STORYBOARD.md)
- [Judging strategy](docs/JUDGING_STRATEGY.md)
- [Submission copy draft](docs/SUBMISSION_COPY.md)
- [Codegeist submission checklist](docs/SUBMISSION_CHECKLIST.md)
- [Release blockers and integration order](docs/BLOCKED_WORK.md)

A verified production installation link and public YouTube video are not available. The project is not yet ready for judge installation or final submission.
