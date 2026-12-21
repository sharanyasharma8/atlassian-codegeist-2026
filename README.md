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

### Accepted main baseline

Accepted pre-integration baseline: `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5` (74/74 in run [50650490752](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50650490752)). Current main after PR #21, PR #28 and PR #34 is `c2ca230100d20c3764d8c9af7702e07b717b85c5`. PR #28's post-merge Application run [50817745386](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50817745386) passed 139/139 on the preceding main; PR #34's exact-head platform runs each passed 140/140. No post-merge integrated application result on `c2ca230...` is recorded.

### Latest component branch tips

These are current branch references. Branch-level results and independent reviews are not combined into one candidate result.

- **Backend PR #21:** merged into main at `2e88302f9914f92aebc6a78c8e63c08e34c96f29`. Its resolver/security review remains anchored to runtime `d5d529c7e231ae370d8d61675a953f3f9722a747`; exact branch CI before merge passed 115/115 application and 9/9 contract tests ([50804246902](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50804246902), [50804246821](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50804246821)).
- **Adapter PR #28:** merged to main at `1010aa95d7beadd2e29c0cc17c52dfc21bdeb7c7` from exact head `265e53e97afd612f7c3d3b96099cb5658dddb5e0` (five adapter-owned files). Exact-head Application runs [50808404879](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808404879) and [50808540798](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808540798), plus post-merge main run [50817745386](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50817745386), each passed 139/139 with zero failures or skips. Account 5 recorded an exact-head source-review PASS.
- **Frontend PR #23:** frozen head `596f95f0e8dcab1f005152127724096b97d09bad`. Its branch checks passed **111/111 application** and **9/9 contracts** ([50796368064](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368064), [50796368253](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368253)); Account 5's frontend privacy review is PASS.
- **Forge platform PR #34:** merged to main at `c2ca230100d20c3764d8c9af7702e07b717b85c5` from exact head `8c44ef2393f782d7ff38a704a6a437939435bea7`; nine platform-owned files only. Exact-head Forge platform runs [50817848598](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50817848598) and [50817858950](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50817858950) each passed 140/140 and structural manifest validation. Account 5's exact-head source review is PASS ([comment 6442439627](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/34#issuecomment-6442439627)). Authenticated Forge CLI lint was skipped; deployment and live Jira acceptance remain unverified.
- **PR #32 consolidated workflow/docs:** clean single-commit rebase at `a836ed0c348e1c8c6a110a10fe1fdba9b3e3d316`, direct parent `c2ca230100d20c3764d8c9af7702e07b717b85c5`, exactly 13 paths. Exact-head normal Application run [50828276016](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50828276016) passed 139/139 across contracts, engine, fixtures, resolver and Jira adapter. JSX/ESLint were conditionally skipped because PR #23 frontend files are not yet integrated; strict mode requires them once the frontend is integrated.

### Account 5 reviewed disposable candidates: candidate-specific PASS results

PR #44 is a disposable draft QA candidate at `151fe39cf6aba01414ee8dcd4dcddbfbf5c78124`, based on accepted main `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`. Its exact pinned inputs were:

- Backend runtime: `d5d529c7e231ae370d8d61675a953f3f9722a747`.
- Adapter production implementation: `bc42fed71d628bdef9f5f7a191576f63b9219352`.
- Platform: `9f61602b613515690944205d5fd533ebf602071d` (the later `17816971...` change added the manifest-regression test to the Forge workflow path filters; it is not the platform pin in PR #44).
- Frontend: `596f95f0e8dcab1f005152127724096b97d09bad`.
- Release documentation snapshot: `d98b1c270fcadd4d27387737dd90a3c0058524b5`.

Candidate application run [50801872777](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50801872777) passed **175/175 application/frontend tests**, plus **1/1 manifest regression**, zero failures and zero skips. The separate platform run [50801872767](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50801872767) passed **139/139**, zero failures and zero skips. Authenticated Forge CLI lint was skipped. Account 5's final independent source/security review is **PASS** on this exact candidate. The strict run was a candidate-specific `pull_request` event, not a manual `workflow_dispatch` of PR #32's current workflow. PR #44 remains disposable, open and unmerged; do not merge it.

### PR #49 source-review PASS on exact candidate only

PR #49 is a disposable draft at exact head `8505ef63c8849644f3176f8aabba78e9054fada6`. Its Application module tests workflow [50808355862](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808355862) and Forge platform validation workflow [50808356127](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50808356127) completed successfully. Account 5 recorded **PASS — independent source review** on this exact SHA ([comment 6441613733](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/49#issuecomment-6441613733)). This PASS covers the candidate's source/integration review only; it is not final main-branch, deployment or release approval. The application run was a normal PR-event check rather than PR #32's manual strict dispatch, and authenticated Forge CLI lint was skipped in the platform run. PR #49 remains a disposable draft and must not be merged.

### Older refreshed candidates PR #46/#47: fixture failures

PR #46 candidate `a381dfab10aac6ee8f0826c21c296dac9586b6cd` and PR #47 candidate `07e04a6846f873c15614fa83619ec2c40b8eebc3` were refreshed with the newer `6492fae...` adapter-owned test overlay and later platform/workflow snapshots. Both failed one integration test:

- PR #46 application [50803177879](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50803177879): **175/176 passed, 1 failed, 0 skipped**; platform [50803177908](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50803177908): **139/140 passed, 1 failed, 0 skipped**.
- PR #47 application [50803614237](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50803614237): **175/176 passed, 1 failed, 0 skipped**; platform [50803614364](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50803614364): **139/140 passed, 1 failed, 0 skipped**.

The same failing test is `actual Jira adapter completes a manager-approved write after assignment and link retries` in `src/resolvers/core.test.mjs` at line 2513. The fixture submits `Blocks` while its resolver metadata stub only provides `Relates`, so approval is rejected before issue creation and `created.length` is 0 instead of 1. Account 5 identified this as a test-harness metadata mismatch, not a changed production resolver or adapter implementation. Correct the adapter-owned fixture and rerun. **No Account 5 final verdict is recorded for PR #46 or #47.** PR #47 is disposable and must not be merged.

### Historical integrated candidate

PR #36 candidate `407aab5e85d92404c98f6201872aa07f8748e541` passed 150/150 in [50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876), but Account 5's final verdict for that exact older candidate was **FAIL — release not approved**. PR #36 is closed and unmerged. Preserve the historical FAIL; it does not override the later PR #44 PASS and does not apply to #46/#47.

### Current release status

**BLOCKED / NOT READY.** PR #34 is integrated at `c2ca230100d20c3764d8c9af7702e07b717b85c5` after Account 5's exact-head PASS. PR #49 also has an Account 5 source-review PASS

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
