# Round 2 task backlog

| ID | Priority | Task | Dependencies | Status | Root cause / solution | Files | Verification / result | Commit |
|---|---|---|---|---|---|---|---|---|
| BR2-001 | P1 | Reconcile feature branch with latest main | None | Completed locally | Preserve both local-first analysis and reviewed safeguards | Git tree | Merge from `21cdc37`; full regression 240 passed, lint/build passed | Pending commit |
| BR2-002 | P1 | Establish integrated baseline | BR2-001 | Completed locally | Verify checks against current target | package/config/tests | 240 tests, lint, build, zero npm audit findings | Pending commit |
| BR2-003 | P1 | AI/evidence independent audit | BR2-001 | Completed locally | Category and source validation | api, prompts, engine, tests | Neutral evidence rejected; mocked API contract passes | Pending commit |
| BR2-004 | P1 | Risk/readiness/reply/scope audit | BR2-001 | Completed locally | Verify formulas and edge cases | engine, tests, README | Shipping exclusion, adjacent uncertainty, budget range fixed; readiness issue not reproduced | Pending commit |
| BR2-005 | P1 | Frontend and judge-flow audit | BR2-001 | Completed locally | E2E complete flows and responsive matrix | App, components, e2e | Chromium 5/5 and Firefox 5/5; WebKit host dependencies missing | Pending commit |
| BR2-006 | P2 | Persistent verification/submission artifacts | BR2-001 | Completed locally | Publish evidence and distinguish external blockers | `.agent`, ROUND2_*.md, screenshots | Matrix, guide, report and 4 screenshots created | Pending commit |
| BR2-007 | P1 | Integrate, test and publish to target branch | BR2-002..006 | In progress | Require green fresh CI and reviewable deployment state before merge | GitHub/Vercel | Candidate: clean install; 240 tests, lint, build, audit pass; Chromium 5/5 and Firefox 5/5. Production smoke had 2 AI fallbacks; previous preview SSO-gated. Candidate commit `ce7097b`; push and fresh checks pending. | `ce7097b` |
