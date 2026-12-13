# Round 2 task backlog

| ID | Priority | Task | Dependencies | Status | Root cause / solution | Files | Verification / result | Commit |
|---|---|---|---|---|---|---|---|---|
| BR2-001 | P1 | Reconcile feature branch with latest main | None | Completed | Preserve local-first analysis, reviewed safeguards, and latest reply/scope fixes | Git tree | Merged through `930a399`; full regression 243 passed | `de9f6a2` |
| BR2-002 | P1 | Establish integrated baseline | BR2-001 | Completed | Verify checks against current target | package/config/tests | Clean install; 243 tests, lint, build, zero npm audit findings | `de9f6a2` |
| BR2-003 | P1 | AI/evidence independent audit | BR2-001 | Completed | Category and source validation | api, prompts, engine, tests | Neutral evidence rejected; mocked API contract passes; live service intermittent with fallback | `de9f6a2` |
| BR2-004 | P1 | Risk/readiness/reply/scope audit | BR2-001 | Completed | Verify formulas and edge cases | engine, tests, README | Shipping exclusion, adjacent uncertainty, budget range, feature/type and deferred-scope regressions fixed | `de9f6a2` |
| BR2-005 | P1 | Frontend and judge-flow audit | BR2-001 | Completed | E2E complete flows and responsive matrix | App, components, e2e | Local Chromium/Firefox 5/5 each; remote CI Playwright passed after installing Chromium, Firefox and WebKit | `de9f6a2` |
| BR2-006 | P2 | Persistent verification/submission artifacts | BR2-001 | Completed | Publish evidence and distinguish external blockers | `.agent`, ROUND2_*.md, screenshots | Matrix, guide, report and 4 screenshots created | `de9f6a2` |
| BR2-007 | P1 | Integrate, test and publish to target branch | BR2-002..006 | Completed | Merge only after local suite and fresh remote release gates pass | GitHub/Vercel | PR #1 merged; GitHub checks and Vercel production deployment succeeded; HTTP 200. Live smoke 1/5 match, 1 differs, 3 AI-unavailable fallbacks. | `de9f6a2` |
| BR2-008 | P2 | Remove deprecated GitHub Actions runtime warning | BR2-007 | Completed | Move CI actions from Node 20 releases to official Node 24 releases | `.github/workflows/checks.yml`, `AI_USE_LOG.md` | Commit `8a0f847` passed the full main workflow, including 15/15 Playwright tests; no Node 20 deprecation warning in run log | `8a0f847` |
