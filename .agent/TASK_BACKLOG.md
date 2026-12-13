# Round 2 task backlog

| ID | Priority | Task | Dependencies | Status | Root cause / solution | Files | Verification / result | Commit |
|---|---|---|---|---|---|---|---|---|
| BR2-001 | P1 | Reconcile feature branch with latest main | None | Completed locally | Preserve local-first analysis, reviewed safeguards, and latest reply/scope fixes | Git tree | Merged through `930a399`; full regression 243 passed, lint/build passed | Pending commit |
| BR2-002 | P1 | Establish integrated baseline | BR2-001 | Completed locally | Verify checks against current target | package/config/tests | Clean install; 243 tests, lint, build, zero npm audit findings | Pending commit |
| BR2-003 | P1 | AI/evidence independent audit | BR2-001 | Completed locally | Category and source validation | api, prompts, engine, tests | Neutral evidence rejected; mocked API contract passes | Pending commit |
| BR2-004 | P1 | Risk/readiness/reply/scope audit | BR2-001 | Completed locally | Verify formulas and edge cases | engine, tests, README | Shipping exclusion, adjacent uncertainty, budget range fixed; readiness issue not reproduced | Pending commit |
| BR2-005 | P1 | Frontend and judge-flow audit | BR2-001 | Completed locally | E2E complete flows and responsive matrix | App, components, e2e | Latest merged tree: Chromium 5/5 and Firefox 5/5; WebKit host dependencies missing | Pending commit |
| BR2-006 | P2 | Persistent verification/submission artifacts | BR2-001 | Completed locally | Publish evidence and distinguish external blockers | `.agent`, ROUND2_*.md, screenshots | Matrix, guide, report and 4 screenshots created | Pending commit |
| BR2-007 | P1 | Integrate, test and publish to target branch | BR2-002..006 | In progress | Merge only after local suite and fresh remote release gates pass | GitHub/Vercel | Candidate `90bcbe1`: 243 tests, lint, build, audit pass; Chromium 5/5 and Firefox 5/5. Fresh GitHub verify, Vercel deployment and preview-comment checks pass; PR clean/mergeable. Preview app is SSO-gated. Merge and production smoke remain. | `90bcbe1` |
