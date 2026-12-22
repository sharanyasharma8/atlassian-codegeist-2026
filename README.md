# Engineering Flow Orchestrator

**Connect recurring customer problems to explainable, manager-approved engineering work.**

Engineering Flow Orchestrator is an Atlassian Forge app for engineering managers and technical leads. It connects customer-facing Jira reports with engineering work across selected projects, helping teams understand which problems are already represented in engineering, which have a possible match, and which still need an owner.

The app groups related customer reports, explains the evidence behind each group, and distinguishes recorded Jira issue links from similarity-based candidates. For uncovered recurring problems, it combines historical assignment evidence with current workload indicators to recommend an assignable developer. A manager can change that recommendation and approve the engineering work from the same Jira workflow.

## The problem

Customer problems often arrive as separate support reports while engineering teams track bugs and tasks in another Jira project. Similar reports are difficult to assess together. Existing engineering work may be hard to find, and a manager may not have enough context to decide who should own an uncovered problem.

Engineering Flow Orchestrator brings that context together before work is created. It helps a manager move from a set of customer reports to one reviewed engineering issue, with the relevant customer issues linked and the decision evidence visible.

## How it works

1. **Choose the Jira projects.** Select a customer-facing project, an engineering project, and the analysis lookback period.
2. **Analyze customer reports.** Retrieve accessible issues from the selected scope and group recurring reports into problem clusters.
3. **Inspect engineering coverage.** See recorded Jira relationships, possible text matches, uncovered clusters, and cases where there is not enough evidence to suggest a match.
4. **Review the evidence.** Open cluster membership, issue context, relevant assignment history, and current unresolved and overdue work indicators.
5. **Review owner recommendations.** See a primary assignable developer for each uncovered recurring cluster and change the proposed owner when needed.
6. **Review the planned Jira change.** Confirm the target project, issue type, link type, summary, owner, customer issues, and structured execution pack.
7. **Approve one cluster.** Jira writes happen only after explicit manager confirmation. The MVP processes one cluster per approval request.
8. **Track the result.** The app creates one engineering issue, assigns the selected owner, adds the execution pack, and links the related customer issues. Creation, assignment, and linking outcomes are tracked separately.

## Evidence and decision rules

The product keeps different kinds of evidence separate so that a suggestion is not presented as a fact.

| Result | Meaning |
|---|---|
| Confirmed relationship | A recorded Jira issue link exists. It does not prove that the customer problem is resolved. |
| Possible engineering match | Text similarity identifies a candidate for review. It is not a confirmed relationship or root-cause finding. |
| Uncovered cluster | No qualifying engineering match was found in the selected project and analysis period. This is not a claim that no related work exists elsewhere in Jira. |
| Insufficient evidence | The available reports do not support a reliable recurring-cluster or match recommendation. |

The analysis engine uses normalized issue text, TF-IDF vectors, cosine similarity, and deterministic complete-linkage clustering. Label overlap and shared informative terms provide additional safeguards against broad topical matches. The synthetic fixtures include both positive examples and intentionally similar or unrelated control issues.

Developer recommendations use historical assignee transitions and related engineering issue evidence first. Current unresolved and overdue assigned-work counts are raw indicators and are used as tie-breakers. Assignment history is evidence of previous involvement, not proof of expertise. Workload counts are not a measure of capacity or availability.

## Approval, safety, and recovery

The application separates analysis from Jira writes.

- No engineering issue is created during analysis or owner recommendation.
- The manager reviews and approves the proposed change before the resolver writes to Jira.
- Each approval request covers one cluster and freezes the reviewed intent.
- Approval reservations are scoped by Jira site, target project, and cluster to prevent conflicting duplicate operations.
- The created issue key is saved before assignment and customer issue linking continue.
- Assignment and link failures can be resumed without creating another engineering issue. Existing links are checked before missing links are added.
- An uncertain create result requires reconciliation. The application does not blindly repeat an ambiguous create request.
- Issue-specific saved results are returned only after a visibility check in the requesting manager's Jira context. Unauthorized responses fail closed and return a minimal acknowledgement.

Jira reads and writes use the current user's permission context. Jira request paths are validated against an explicit endpoint allowlist before being passed to Forge's trusted-route API.

## Built on Atlassian Forge

Engineering Flow Orchestrator is implemented as a Jira global page using Atlassian Forge.

- **Forge UI:** Native Jira global-page experience built with `@forge/react`.
- **Frontend integration:** `@forge/bridge` invokes the Forge resolver.
- **Backend:** Forge resolver functions and `@forge/api` handle Jira Cloud REST requests in the current user's context.
- **Analysis:** Shared JavaScript modules perform normalization, clustering, coverage classification, and developer recommendations.
- **State and recovery:** Forge KVS stores scoped analysis snapshots. Forge Custom Entity Store persists approval reservations and operation outcomes with conditional state transitions.
- **Retention:** A daily scheduled handler implements detailed-record compaction and minimal deduplication tombstones. Hosted scheduled execution still requires live verification.
- **Runtime:** Node.js 26, with stable Forge bridge and React SDK dependencies.

## Codegeist 2026

**Category: Apps for Software Teams**

The project supports the Codegeist theme of giving software teams the context to ship with confidence. It connects customer problem reports, engineering coverage, historical assignment evidence, and current work indicators so that managers can make a better-informed engineering allocation decision.

It meets the core technology direction through an Atlassian Forge app integrated with Jira Cloud. The implementation uses a Jira global page, Forge resolver, Forge UI, Forge APIs, and Jira issue data.

See the [Codegeist 2026 event page](https://codegeist2026.devpost.com/) and the [official competition rules](https://codegeist2026.devpost.com/rules) for the submission and judging requirements.

## Synthetic data and tests

The repository includes fictional Jira-shaped fixtures for recurring export timeouts, inventory synchronization, delayed login codes, payment retries, billing webhooks, and unrelated control issues. Assignment history, current work indicators, and expected labels are included for evaluation.

The fixtures are test inputs, not customer data and not an importable Jira demo dataset. Expected labels are kept separate from the analysis inputs so that tests evaluate calculated results rather than return prewritten answers.

Use Node.js 26 and run commands from the repository root.

```bash
npm ci
npm run validate:manifest
npm test
```

The `npm test` script runs contract, engine, fixture, resolver, Jira adapter, and manifest validation tests. The full application workflow also runs the three frontend regression suites, bundles the frontend JSX, checks it with ESLint for undefined variables, and validates module syntax.

To run all eight application test suites locally:

```bash
node --test \
  tests/contracts.test.mjs \
  src/engine/analysis.test.mjs \
  tests/fixtures.test.mjs \
  src/resolvers/core.test.mjs \
  src/jira/adapter-core.test.mjs \
  src/frontend/approval-validation.test.mjs \
  src/frontend/approval-results.test.mjs \
  src/frontend/execution-pack.test.mjs
```

The latest recorded main Application workflow after the Forge SDK and Jira route fixes passed **178/178 tests**, including the frontend build, lint, and syntax checks. This was a normal push-triggered CI run, not the strict integrated-release dispatch and not a live Jira acceptance test. See [the workflow run](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50877659788).

## Judge access and release status

The application source and automated regression coverage are integrated on `main`. Follow-up platform fixes are included in [PR #53](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/53), which moved the Forge bridge and React SDK dependencies to stable releases, and [PR #54](https://github.com/sharanyasharma8/atlassian-codegeist-2026/pull/54), which added validated trusted Jira request routes and regression coverage.

A verified judge installation link is not available in this repository, and live installation and end-to-end Jira acceptance after these platform fixes have not been independently verified. A public YouTube demo is also not linked here. Codegeist requires judges to receive an installation link and a public demonstration video shorter than five minutes. Automated tests do not replace those release and submission requirements.

The [judge setup guide](docs/JUDGE_SETUP.md) explains the required Jira test environment and installation procedure. The [historical release ledger](docs/RELEASE_LEDGER.md) records the earlier integrated baseline and its release evidence. The later platform changes are documented in PRs #53 and #54.

## Project documentation

- [Architecture and data interpretation](docs/ARCHITECTURE.md)
- [Approval storage, reservations, and recovery](docs/APPROVAL_STORAGE.md)
- [Acceptance test plan](docs/ACCEPTANCE_TESTS.md)
- [Judging strategy](docs/JUDGING_STRATEGY.md)
- [Judge setup instructions](docs/JUDGE_SETUP.md)
- [Demo storyboard](docs/DEMO_STORYBOARD.md)
- [Devpost submission copy](docs/SUBMISSION_COPY.md)
- [Codegeist submission checklist](docs/SUBMISSION_CHECKLIST.md)
- [Synthetic fixture guide](fixtures/README.md)
- [Analysis engine and decision rules](src/engine/README.md)

## Known limitations

- TF-IDF matching is lexical. It can miss reports that use different wording and can surface reports that are textually similar but describe different causes.
- Similar descriptions do not establish a shared root cause.
- Jira links establish recorded relationships, not resolution.
- Assignment history does not establish expertise.
- Assigned-work counts do not establish capacity or availability.
- Results are limited to issues the current user can access in the selected projects and analysis period.
- The MVP approves one problem cluster per request.
- Synthetic fixture results do not establish production accuracy or customer impact.
