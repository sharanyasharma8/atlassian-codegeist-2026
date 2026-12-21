# Release blockers and integration register

**Status date:** December 21, 2026.

This register separates branch-level QA, integrated automated validation, Forge runtime acceptance and submission readiness. Independent branch test counts must not be added together.

## Frozen branches

| Workstream | Exact head | Branch-level CI | Independent QA |
|---|---|---|---|
| Backend / PR #21 | `d5d529c7e231ae370d8d61675a953f3f9722a747` | 115/115 application; 9/9 shared contracts. [Application](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792512683), [contracts](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50792512665). | PASS for resolver/security logic: immutable no-key origin authorization, strict visibility checks, claim-loser/expired-reservation denial and retention unit tests. |
| Adapter / PR #28 | `bc42fed71d628bdef9f5f7a191576f63b9219352` | 138/138 application; 9/9 shared contracts. [Application](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796737682), [contracts](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796737571). | PASS: real adapter-to-resolver 403 test, direct visibility tests, JQL duplicate-page, active-work minimization and asymmetric link tests. |
| Platform / PR #34 | `9f61602b613515690944205d5fd533ebf602071d` | Structural validation and 115 application tests. [Platform run](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796467950). | PASS at source/schema level. Manifest and validator include `originatingAccountId: string`. Authenticated Forge CLI lint remains unverified. |
| Frontend / PR #23 | `596f95f0e8dcab1f005152127724096b97d09bad` | 111/111 application; 9/9 shared contracts. [Application](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368064), [contracts](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50796368253). | PASS for Existing approval redaction, no hidden details and no retry presentation. |
| Release documentation / PR #32 | `d98b1c270fcadd4d27387737dd90a3c0058524b5` | Latest docs branch run [50798713578](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50798713578): 74/74 documentation-branch tests. | The requested `dc68e4f1dfbebfbc023d2c584f4355be457f27c9` is an ancestor of this current head, followed by 15 later commits. The docs-only run is not integrated validation. |

## Integration controls

The disposable candidate branch is `audit/account5-integrated-release-20261221`, based on accepted main `0032b9b6a2bd5801e047a15c964c8cefe74dd6c5`. Account 6's strict workflow is extended in this QA candidate to require platform configuration and execute Forge manifest validation plus its regression test.

The available GitHub Actions connection has no manual workflow-dispatch operation. The candidate therefore uses a dedicated pull-request trigger that enforces the same `integrated-release` preflight and mandatory test list. This is not described as a manual `workflow_dispatch` event.

## Platform and retention

Backend unit tests cover 90-day detail compaction, the five-field durable tombstone, cursor pagination, repeated-cursor rejection and replay without a second create. Manifest source now matches the backend schema and declares both indexes and the daily trigger. These tests do not prove real Forge transaction or schedule behavior. Authenticated Forge lint, development deployment, ACTIVE index registration and live Custom Entity Store acceptance remain NOT TESTED. Project/data-owner approval of the 90-day policy remains outstanding.

## Historical PR #36

PR #36 remains closed and unmerged. Candidate `407aab5e85d92404c98f6201872aa07f8748e541` passed 150/150 tests in [run 50778520876](https://github.com/sharanyasharma8/atlassian-codegeist-2026/actions/runs/50778520876), but Account 5 issued **FAIL** for that older source snapshot. Preserve that verdict for that exact SHA only.

## Remaining release gates

- Strict integrated candidate validation on one exact SHA: all eight app suites, JSX build, ESLint/no-undef, frontend syntax, manifest structural check and validator regression test must run. Missing files or skipped required checks are failures.
- No unresolved P1 or P2 software correctness/security defect.
- Authenticated Forge CLI lint, authorized non-production deployment and ACTIVE index verification.
- Live Custom Entity Store transactions, persisted origin identity, retention pagination/tombstone durability and scheduled trigger verification.
- Data-owner approval for the 90-day retention policy.
- Live Jira permissions, issue creation, assignment, linking and recovery on an authorized non-production site.
- External app sharing, independent judge installation, public demonstration and Devpost submission.

Software integration QA and live runtime acceptance are separate gates. No merge of the disposable QA PR is authorized by this register.