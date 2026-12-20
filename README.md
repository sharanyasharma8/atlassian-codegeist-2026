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

The end-to-end application acceptance plan is in [docs/ACCEPTANCE_TESTS.md](docs/ACCEPTANCE_TESTS.md). It includes approval gating, partial write failures and duplicate confirmation checks. These write-path checks remain manual acceptance requirements until the Jira adapter, resolver and approval handlers are implemented and can be exercised on an installed Jira site.

Do not interpret fixture and engine unit tests as proof that the full Forge application has passed installation or live Jira testing.

## Documentation

- [Architecture and data interpretation](docs/ARCHITECTURE.md)
- [Acceptance test plan](docs/ACCEPTANCE_TESTS.md)
- [Judging strategy](docs/JUDGING_STRATEGY.md)
- [End-to-end acceptance checklist](tests/ACCEPTANCE.md)
- [Judge setup instructions](docs/JUDGE_SETUP.md)
- [Demo storyboard](docs/DEMO_STORYBOARD.md)
- [Devpost submission copy](docs/SUBMISSION_COPY.md)

## Installation

The production Forge installation link and final configuration steps will be added after the application is deployed and sharing is enabled.

See [Judge setup instructions](docs/JUDGE_SETUP.md). The document contains placeholders that must be replaced and tested before submission.

## Limitations

- Similarity can produce false positives and false negatives.
- Similar descriptions do not prove a shared root cause.
- Recorded links do not prove that a problem is resolved.
- Assignment history does not prove expertise.
- Assigned-work counts do not prove availability.
- Results are limited to accessible issues in the selected projects and analysis periods.

## Project status

The shared contract, request validators, analysis engine, synthetic fixtures, Jira adapter, resolver core and manager-facing Forge UI are integrated into `main`.

The latest Node 26 application workflow on `main` passed **73 tests with 73 passing and 0 failing**. It also passed the JSX build check for the frontend. These checks cover shared request validation, the analysis engine, fixture integrity, Jira adapter behaviour and resolver approval safeguards.

The project is not yet deployable. There is no registered Forge app ID, `manifest.yml`, `package.json` or lockfile in this repository. The app must be registered once from an Atlassian Developer account before a deployable manifest can be completed. Forge lint/deploy and live Jira-site acceptance tests have not been run.

Judge setup still needs a real installation link, a verified sample-data procedure and the public demo video. Synthetic repository fixtures do not automatically seed a Jira site.
