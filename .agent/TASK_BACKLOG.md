# Task backlog

## BR-001 — Fix website performance wording classified as deadline

- **Priority:** P1; **Dependencies:** none; **Status:** complete.
- **Root cause:** deadline support treated any “faster” in an entire sentence as delivery timing.
- **Solution:** reject the performance-only phrase when site/page/load/performance context exists and no delivery cue exists.
- **Files:** `src/engine/labeller.js`, `tests/finalReliability.test.js`, `tests/labeller.test.js`.
- **Verification:** regression rejects “site look better and faster”; accepts “finish faster”; full suite 253/253.
- **Commit:** `75eaedd` (merged in `dabe13c`, PR #2).
- **Limitations:** heuristic context; uncommon wording still needs human review.

## BR-002 — Apply explicit Confirmed-to-Unclear reply revision with undo

- **Priority:** P1; **Dependencies:** reply analysis; **Status:** complete.
- **Root cause:** lower-ranked Unclear updates were always ignored unless they were withdrawals; only Confirmed-to-Confirmed changes could use change cues.
- **Solution:** same-clause explicit revision cues apply the Unclear state, record an audit change and preserve undo.
- **Files:** `src/engine/replyLoop.js`, `tests/finalReliability.test.js`.
- **Verification:** flexible budget replaces fixed amount; audit says Confirmed → Unclear; undo restores original quote; full suite 253/253.
- **Commit:** `75eaedd` (merged in `dabe13c`, PR #2).
- **Limitations:** requires explicit recognized cue such as “Actually”.

## BR-003 — Treat “not only” scope language as additive

- **Priority:** P1; **Dependencies:** mention parser; **Status:** complete.
- **Root cause:** bare `not` negator incorrectly excluded the feature before “only”.
- **Solution:** ignore `not` when it governs “only” or “just”; preserve ordinary negation.
- **Files:** `src/engine/facts.js`, `tests/finalReliability.test.js`.
- **Verification:** payments/admin become new scope; “do not need payments” stays excluded; full suite 253/253.
- **Commit:** `75eaedd` (merged in `dabe13c`, PR #2).
- **Limitations:** keyword/clause-level scope parser remains heuristic.

## BR-004 — Bound NIM transient retry and safe response recovery

- **Priority:** P1; **Dependencies:** Vercel/NIM API; **Status:** implemented; mocks pass; deployed fallback verified; provider cause unresolved.
- **Root cause:** one upstream transient error ended optional refinement; all-dropped 200 responses looked like successful empty output; diagnostics were absent.
- **Solution:** one capped retry for selected transient statuses/network `TypeError`; obey `Retry-After` within total timeout; no retry on auth, invalid payload or timeout; generic error codes; safe empty-invalid rejection; metadata-only diagnostic event; preserve local keywords and server drop count.
- **Files:** `api/extract.js`, `src/engine/analyse.js`, `tests/extract.test.js`, `tests/analyse.test.js`.
- **Verification:** transient network and 429 recovery, one-attempt auth/timeout failure, all-dropped rejection, no sensitive diagnostic content and fallback tests pass; full suite 253/253.
- **Commit:** `75eaedd` (merged in `dabe13c`, PR #2).
- **Limitations:** NVIDIA/Vercel diagnostics unavailable; latest production smoke had one AI refinement and four rules-only fallbacks.

## BR-005 — Reproducible separate Round 2 evaluation

- **Priority:** P2; **Dependencies:** engine contracts; **Status:** complete.
- **Root cause:** five historical expected labels were being treated too much like accuracy truth.
- **Solution:** preserve historical fixtures; add 14 agent-reviewed cases and a deterministic evaluation script/report.
- **Files:** `evaluation/round2-reviewed-cases.json`, `evaluation/round2-results.json`, `scripts/evaluate-round2.mjs`, `package.json`.
- **Verification:** 56/56 category agreements, 23/23 evidence quote checks, 8/8 risk bands, scope 3/3, reply/undo 1/1, unsupported proposals 2/2.
- **Commit:** `75eaedd` (merged in `dabe13c`, PR #2).
- **Limitations:** small agent-reviewed synthetic set; not human ground truth and not live model accuracy.

## BR-006 — Full product journey, docs and submission artifacts

- **Priority:** P2; **Dependencies:** BR-001–005; **Status:** complete; final production evidence and artifacts are synchronized.
- **Solution:** add a 3-reply Chromium/Firefox journey; capture current app screenshots; update feature matrix/reports/demo/AI log; revise exactly 15 slides and export PDF.
- **Files:** `e2e/workspace.pw.js`, `screenshots/round2/*`, docs and final presentation artifacts.
- **Verification:** local Chromium/Firefox 12/12; GitHub CI 18/18; 15-slide PDF and editable deck rendered and inspected.
- **Commit:** `75eaedd` (merged in `dabe13c`, PR #2).
- **Limitations:** preview SSO prevented direct preview interaction; screenshots are authentic local release captures.

## BR-007 — Release, deployment and production smoke

- **Priority:** P0/P1 release gate; **Dependencies:** BR-001–006; **Status:** complete; deployed, smoke-tested and documented.
- **Root cause:** none; GitHub and Vercel access were available for the authorized release workflow.
- **Solution:** push branch, PR checks, merge under authorized workflow, verify deployment commit and run one bounded production smoke.
- **Files:** release status and verification report.
- **Verification:** PR #2 passed checks (18/18 browser CI); merged `dabe13c`; Vercel success; public HTTP 200; five-request smoke completed (1/5 AI refinement, 4/5 fallback).
- **Commit:** source `75eaedd`; merge `dabe13c`; PR #2.
- **Limitations:** preview SSO; no NVIDIA/Vercel diagnostics; intermittent AI availability remains.

## BR-008 — Remove unsupported lint dependency pairing

- **Priority:** P2; **Dependencies:** none; **Status:** complete.
- **Root cause:** clean install warned that ESLint 9.39.5 was unsupported; `eslint-plugin-react@7.37.5` capped its ESLint peer at v9 although the only configured React rule was JSX-variable usage.
- **Solution:** move to ESLint 10.17, remove the plugin and rely on core JSX reference handling.
- **Files:** `eslint.config.js`, `package.json`, `package-lock.json`, `README.md`, `AI_USE_LOG.md`.
- **Verification:** fresh `npm ci` no warning, `npm run lint` passed, 253 tests passed, audit zero.
- **Commit:** `75eaedd` (merged in `dabe13c`, PR #2).
- **Limitations:** no additional React-specific lint rules were active before or after.
