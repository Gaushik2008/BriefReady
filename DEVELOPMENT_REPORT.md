# BriefReady development report

> **Latest release-hardening checkpoint (2026-12-13):** The sections below are chronological history and some counts describe older checkpoints. PR #2 merged the Round 2 hardening to `main` as `dabe13c399698a3b5946d6666ed6cb7288b388fb`; GitHub CI and Vercel deployment reported success. Current verification and the five-case production smoke are recorded at the end of this file and in `ROUND2_VERIFICATION_REPORT.md`.

## Phase 1 — Comprehensive audit and baseline

**Status:** Completed. The release branch includes the current upstream baseline, `65c2693`.

**Objective:** Record the behavior of `5ad67fe` before making changes.

**Findings:**

- **P1** Quote validation retained edited model wording, accepted lexical near-matches and sometimes discarded meaningful punctuation. Classification accepted valid quotes assigned to the wrong category, and rules promoted contradictory or negated quantities.
- **P1** An unexpected successful API payload could break analysis. Neither browser nor upstream provider requests had a deadline.
- **P1** A new analysis could silently replace a draft. Reply completion could overwrite an audit undo made while the request was pending.
- **P1** The dependency audit reported 2 critical, 2 high and 3 moderate dev-tool findings. No such finding was observed in the production dependency tree from the counts alone.
- **P2** Rate-limit bookkeeping accumulated expired entries and was instance-local. Markdown exports accepted raw user-controlled syntax.
- **P2** Deleting and re-adding a manual line reused existing IDs. Result tables, small hit areas and the skip link needed mobile and keyboard work.
- **P3** Missing favicon and social metadata. README described planned configuration, nonexistent sharing actions and stronger guarantees than the app provided.

**Implemented changes:** Created the release branch and recorded the baseline.

**Files changed:** `DEVELOPMENT_REPORT.md` (audit and implementation checklist).

**Tests executed:** `npm ci`, `npm test`, `npm run build`, `git diff --check`, `npm audit --json`, `gh issue list --limit 30`, and one Chromium landing navigation with console/network capture.

**Test results:** The starting checkout at `5ad67fe` passed 99 unit tests. The shipped baseline at `65c2693` passed 189 across 23 files. No open issues returned. Public HTML, JS and CSS returned 200. Chromium logged one 404 resource message. The live comparison matched 2 of 5 historical targets, differed on 2, and fell back on 1. The production landing screenshot is `/tmp/briefready-before.png`.

**Before vs. after:** Upstream production baseline JS 238.78 kB (75.96 kB gzip), CSS 19.25 kB (4.52 kB gzip). Single unthrottled public navigation load event at 2,224 ms on Chromium at 1440 × 900. The Lighthouse comparison below uses local loopback for both versions.

**Commit:** `feature/production-readiness`, branched from `5ad67fe`.

**Remaining issues:** The fixture targets are historical judgments and need independent human review. GitHub authentication works with network access.

**Next phase:** Add failing tests, make the source evidence authoritative, reject mismatched facts, handle ambiguous quantities, then verify the seven-category risk and question output.

### Development checklist

- [x] Inventory source, deployment, tests, configuration, docs, history and open issues.
- [x] Verify evidence, rules, conflict handling, risk and questions.
- [x] Redesign the workspace and protect active drafts.
- [x] Exercise reply, edit, audit and export workflows in a browser.
- [x] Verify the responsive width matrix in Chromium and Firefox.
- [x] Bound requests, provider execution and output. Audit upgrade results.
- [x] Measure accessibility, assets and loading. Add public metadata.
- [x] Update documentation and enforce reproducible checks in CI.
- [x] Verify the clean release candidate and PR deployment checks; preview is SSO-gated.
- [x] Perform independent review and rerun targeted checks.

## Phase 2 — Core engine correctness

**Status:** Completed for automated regression coverage.

**Objective:** Ground decisions in original wording, handle conflicting facts and keep the seven weighted categories consistent.

**Findings:** P1 lexical fuzzy matches and altered punctuation could change meaning. P1 conflicting or negated rule evidence could become Confirmed. P2 older pending conflicts could supersede a later reply and currency changes could be missed. P2 overlapping conflict and generic questions duplicated work.

**Implemented changes:** Match formatting equivalents with source offsets, keep omitted context in split quotes, reject changed words and isolated mismatched facts, downgrade qualifying contexts and ambiguous numeric dates, preserve risk weights, detect budget currency changes, and prioritize the specific conflict question. Resolving an obsolete conflict records that it was superseded.

**Files changed:** `src/engine/validator.js`, `src/engine/labeller.js`, `src/engine/rules.js`, `src/engine/facts.js`, `src/engine/replyLoop.js`, `src/engine/conflicts.js`, `src/engine/questions.js`, and corresponding tests.

**Tests executed:** `npm test -- tests/evidence.test.js`, then `npm test`.

**Test results:** Initial new evidence suite 7 passed and 11 failed on the old engine. After resolving upstream changes, 206 passed and 0 failed. The two later currency and stale-reply tests reproduced their defects, then passed in the 218-test suite.

**Before vs. after:** Published baseline 189 unit tests. Release engine now rejects edits and ships verbatim slices. Score boundaries remain 30/31 and 60/61.

**Commit:** `f2f0ecd`, `aac9ad7`.

**Remaining issues:** Semantic checks are heuristic. Detailed contract semantics, locale-specific parsing and assessment calibration still require reviewer input.

**Next phase:** Refine the request form and result workspace.

## Phase 3 — Workspace design

**Status:** Completed.

**Objective:** Clarify the first-use experience and make it harder to lose a draft.

**Findings:** P1 reanalysis could silently reset or discard the draft. P1 reply completion could overwrite an undo. P2 narrow tabs, small controls and unclear download labels complicated navigation.

**Implemented changes:** Redesigned the intake around the form, preserved the shipped five-tab workspace, added explicit new-analysis and replace confirmation, retained drafts on failed replacement, locked competing actions while requests run, surfaced fallback notices, distinguished draft and client Markdown, and reported detectable download failures.

**Files changed:** `src/App.jsx`, `src/components/`, `src/index.css`, `src/download.js`, `tests/redesign.test.jsx`.

**Tests executed:** `npm test`, `npm run build`, Playwright workflow and screenshots.

**Test results:** 206 unit tests initially passed with the landing changes. Browser workflow and state checks recorded in Phases 4 and 5. The old appearance is captured at `/tmp/briefready-before.png`.

**Before vs. after:** Ready-to-use intake on landing, 44 px button height, separate reset and edit controls, focus lands on results after successful analysis.

**Commit:** `11b39d9`.

**Remaining issues:** Browser-managed print and download outcomes after a save dialog opens cannot be observed reliably by JavaScript.

**Next phase:** Verify the complete interaction flow against the built assets.

## Phase 4 — Functional browser tests

**Status:** Completed on Chromium and Firefox.

**Objective:** Verify the actual request-to-export flow and failure paths.

**Findings:** P2 two different buttons exposed the same Markdown label. Static tests did not cover input, clipboard, focus, undo or download behavior.

**Implemented changes:** Repeatable Playwright scenarios check keyboard focus, all seven evidence rows, clipboard text, duplicate submission handling, offline fallback, preservation after a 429 replacement failure, reply risk recalculation, undo/redo, brief editing, checklist state, client and draft exports, print entry point, and confirmed reset.

**Files changed:** `e2e/workspace.pw.js`, `playwright.config.js`, `package.json`, `src/components/ClientBrief.jsx`.

**Tests executed:** `E2E_ALL_BROWSERS=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome npm run test:e2e -- --project=chromium --project=firefox`.

**Test results:** 8 passed, 0 failed across Chromium and Firefox, including full journeys at 390 and 1280 px and simulated download failures. Extraction routes were mocked with synthetic inputs.

**Before vs. after:** Zero browser regression scripts to a repeatable workflow and edge-case suite.

**Commit:** `11b39d9`, `bfc7018`.

**Remaining issues:** Physical devices and permission dialogs need manual verification.

**Next phase:** Verify each workspace at the requested widths.

## Phase 5 — Responsive and cross-browser

**Status:** Partially completed. Chromium and Firefox completed the viewport matrix. Local WebKit could not launch.

**Objective:** Keep the app usable from 320 px through 1920 px.

**Findings:** P2 long client content and dense tabs were fragile at small widths.

**Implemented changes:** Wrapped tabs and export controls, reduced small-screen padding, wrapped unbroken input, increased touch targets and removed sticky chrome that could cover focused elements.

**Files changed:** `src/index.css`, `src/components/Tabs.jsx`, `src/components/SummaryStrip.jsx`, `src/components/DecisionTable.jsx`, `e2e/workspace.pw.js`.

**Tests executed:** Playwright at 320, 375, 390, 430, 768 (landscape), 1024, 1280, 1440 and 1920 CSS pixels, checking each of five tabs.

**Test results:** All 45 width/tab pairs passed on each available engine. The local WebKit attempt was blocked by missing host libraries (ICU, libevent, libavif). CI installs browser dependencies on an isolated runner.

**Before vs. after:** Responsive paths now have overflow assertions and browser screenshot attachments.

**Commit:** `11b39d9`, `bfc7018`.

**Remaining issues:** Local WebKit verification and physical-device testing.

**Next phase:** Validate API trust boundaries and dependency upgrades.

## Phase 6 — API reliability and security

**Status:** Completed locally. Deployment-wide controls require Vercel access.

**Objective:** Bound processing and protect user data and provider credentials.

**Findings:** P1 malformed successful payloads could throw outside fallback. P1 upstream calls could run without a deadline. P1 npm reported two critical and two high development-tool findings. P2 limiter state grew without expiry and Markdown could interpret user text as syntax.

**Implemented changes:** Validate JSON type, shape and length before contacting the provider, cap response bytes, abort after 20 seconds, return generic errors, validate model evidence server-side and again in the browser, cap and expire IP counters, keep secrets in server code, supply the model with structured data, escape Markdown, and send non-cacheable API responses and app security headers.

**Files changed:** `api/extract.js`, `src/engine/analyse.js`, `src/engine/extraction.js`, `src/engine/markdown.js`, `src/engine/exportBrief.js`, `src/engine/clientBrief.js`, `prompts/extraction.md`, `vercel.json`, `package-lock.json` and focused tests.

**Tests executed:** `npm test -- tests/extract.test.js tests/analyse.test.js`, `npm audit --audit-level=high`, built bundle source inspection and preview header check.

**Test results:** Six new API/response assertions initially failed, then passed. Clean dependency installation reported zero advisories. No provider secret reference was present in the frontend source.

**Before vs. after:** Seven npm advisories to zero at verification time. No upstream deadline to a bounded 20-second provider request and the existing 25-second browser fallback.

**Commit:** `ed789e6`, `bfc7018`.

**Remaining issues:** Per-instance IP limits are best effort. Configure and verify a deployment-wide limit before relying on it for quota protection. The changes do not make the AI immune to prompt injection. Live provider retention and model behavior are unverified for this branch.

**Next phase:** Benchmark and audit the built public and result screens.

## Phase 7 — Performance, accessibility and SEO

**Status:** Completed for lab measurements.

**Objective:** Measure the public page and improve workflow accessibility and discoverability.

**Findings:** P2 skip navigation led to empty results before analysis. P3 missing meta description, favicon, crawl controls and share metadata.

**Implemented changes:** Focus and input semantics, reduced-motion support, favicon, canonical URL, page description, social text metadata, robots configuration and a preview that mirrors the deployed security headers.

**Files changed:** `index.html`, `public/`, `src/index.css`, `src/App.jsx`, `vite.config.js`, `vercel.json`.

**Tests executed:** Lighthouse 12.8.2 default mobile simulation, Chromium through local preview for both revisions, plus Playwright keyboard navigation.

**Test results:** Baseline → candidate scores Performance 100 → 100, Accessibility 100 → 100, Best Practices 96 → 100, SEO 82 → 100. LCP 1.359 s → 1.357 s and CLS 0 → 0. Lab TBT 0 ms in both. The differences in paint time are too small to interpret. Axe 4.14.1 reported zero violations on desktop and mobile landing states and all five mobile tabs.

**Before vs. after:** JS and CSS increased slightly with safeguards and the workspace refresh. This run measured landing load, without AI or client data.

**Commit:** `11b39d9`, `bfc7018`.

**Remaining issues:** Field INP and real-world performance are unmeasured. Lighthouse does not establish WCAG conformance.

**Next phase:** Make verification reproducible and document deployment conditions.

## Phase 8 — Maintainability and documentation

**Status:** Completed.

**Objective:** Pin dependencies, run checks in CI and align the public docs with behavior.

**Findings:** P2 install scripts lacked a clean-install CI checks gate. P3 docs advertised fuzzy matching, share links and prompt-injection guarantees that did not match the release.

**Implemented changes:** ESLint and GitHub Actions, pinned lockfile, setup and rollout documentation, and shared helpers for downloads and Markdown. The repo retains React, Vite, Tailwind, Vitest and NVIDIA NIM.

**Files changed:** `.github/workflows/checks.yml`, `eslint.config.js`, `package.json`, `package-lock.json`, `README.md`, `AI_USE_LOG.md`.

**Tests executed:** `npm ci`, `npm run lint`, `npm test`, `npm run build`, `git diff --check`.

**Test results:** Initial static analysis caught two unused imports. Both removed and lint passed. The patched Vite 6 and Vitest 4 toolchain ran the suite successfully.

**Before vs. after:** No CI job or lint command to a clean-install, lint, test, build, advisory and browser gate.

**Commit:** `bfc7018` and release documentation commit.

**Remaining issues:** Remote CI will run when the branch and PR are published. Local npm 10 required a lockfile generated by npm 11 to resolve optional peer dependencies, then ran `npm ci` successfully.

**Next phase:** Run the final release verification and publish the review branch.

## Phase 9 — Release verification

**Status:** Partially completed. Local checks passed. Remote rollout verification is tracked separately.

**Objective:** Verify a clean production build and package its changes for review.

**Findings:** The live site matched two of five historical fixtures. Vercel and NVIDIA preview verification is required before promoting the branch. Host support prevented a local WebKit check.

**Implemented changes:** Added rollout and rollback steps, updated Vercel security and runtime configuration, compared the production baseline and release, and committed the implementation on the dedicated release branch.

**Files changed:** `README.md`, `DEVELOPMENT_REPORT.md`, `AI_USE_LOG.md`.

**Tests executed:** `npm ci`, `npm run lint`, `npm test`, `npm run build`, `npm audit --audit-level=high`, `git diff origin/main --check`, Playwright Chromium and Firefox, axe, and local Lighthouse. Handler tests exercise the provider contract with real Node Response objects and synthetic data.

**Test results:** 218 unit/integration tests and 8 browser scenarios passed before the final independent-review fixes. Those fixes then passed lint, all 226 unit/integration tests, production build, and all 4 Chromium browser scenarios (390px and 1280px complete workflows, invalid/slow/error handling, and responsive width matrix). Firefox passed the prior 8-scenario run. A local WebKit run was blocked, and field INP scoring was unavailable.

**Before vs. after:** Upstream 189 unit tests → candidate 218. Gzipped JS about 75.96 → 78.10 kB and CSS 4.52 → 5.00 kB. Refer to Phase 7 for lab scores.

**Commit:** `feature/production-readiness`; implementation commits listed with each phase.

**Remaining issues:** Production promotion awaits review, a verified preview with provider credentials, and validation of the model against reviewed examples.

**Next phase:** Independent engineering review and resolution of any confirmed regressions.

## Phase 10 — Independent quality review

**Status:** Completed locally; final changes are being published to the existing review branch.

**Objective:** Challenge evidence handling, reply-loop state, undo behavior, rate limits, and regression coverage.

**Findings:** The review surfaced seven defects: conditional requirements could be treated as unconditional; duplicate rules could misassociate evidence; explicit withdrawals were ignored; equivalent facts could be flagged as conflicts; late replies could reorder conflict resolution; edits and checklist state could be lost across reply analysis and undo; rules-only replacement could discard an edited workspace after an API timeout. Retry-After could also understate the active quota window.

**Implemented changes:** Preserve conditions and source offsets while deduplicating equivalent rule evidence, handle explicit withdrawals and chronological conflict updates, restore edited and checked brief lines by original evidence during undo/reply refresh, require confirmation before replacing an existing workspace after provider timeout, and derive Retry-After from the actual per-IP window.

**Files changed:** `api/extract.js`, `src/App.jsx`, `src/engine/{brief,labeller,replyLoop,validator}.js`, focused unit tests, and `e2e/workspace.pw.js`.

**Tests executed:** `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e -- --project=chromium`, `git diff --check`.

**Test results:** 226 unit/integration tests passed; 4 Chromium browser scenarios passed; lint, production build, and diff check passed. Build output was 245.00 kB JS (78.22 kB gzip) and 21.72 kB CSS (5.00 kB gzip).

**Before vs. after:** Seven review findings plus one quota-window defect received regression coverage; the browser suite verifies preserving draft/checklist state through reply analysis and undo and confirms explicit replacement before losing edits.

**Commit:** Final independent-review fix commit recorded in Git history.

**Remaining issues:** Remote CI, Vercel preview/provider behavior, local WebKit and field performance remain unverified in this environment. Per-instance rate limiting is best effort.

**Next phase:** Review remote checks and confirm the submitted branch remains isolated from production.

## Overall evidence and limitations

Historical checkpoint before the Round 2 integration: screenshots at `/tmp/briefready-before.png`, `/tmp/briefready-after.png`, `/tmp/briefready-mobile.png`, and `/tmp/briefready-results-mobile.png`; local mobile Lighthouse scores 100/100/100/100 with LCP 1.357 s, CLS 0, TBT 0 ms; axe reported zero automated violations on the checked landing states and five mobile workspace tabs. These are lab/automated results, not field research or screen-reader certification. The final production state is recorded in the Round 2 section below.

Historical checkpoint before final Round 2 integration: the independent review found and fixed eight correctness issues (seven evidence/reply/draft findings plus a quota-window Retry-After defect). The updated final verification and release state are documented below.

## Round 2 integration on current main

The feature branch was reconciled with `origin/main` at `21cdc37`, which had introduced instant local analysis and optional AI refinement after the original release branch point. The merge keeps the quick read local, AI refinement opt-in, validated provider payloads and the earlier evidence, rate-limit, draft-preservation and undo fixes. A replacement request is validated before confirmation; a failed refinement keeps the already-visible local result.

Three read-only independent audits found four reproducible defects: category-neutral verbatim quotes could confirm an unrelated AI decision; explicit shipping exclusion could appear included; sentence-wide uncertainty could hide a definite second scope change; and a valid budget range could be interpreted as contradictory amounts. These are fixed with regressions. The proposed readiness action issue was inspected and did not reproduce. The integration also fixed a 320px overflow from the request controls, made them at least 44px tall, cleared the input after starting over, and adjusted the skip link to target the request field on the landing page.

**Current verification:** `npm test` passed 243 tests (28 files); `npm run lint`, `npm run build`, and `npm audit --audit-level=high` passed with zero vulnerabilities. The build is 249.80 kB JS (79.47 kB gzip) and 20.64 kB CSS (4.80 kB gzip). Five Chromium and five Firefox browser scenarios passed locally, including widths 320–1920 px. GitHub Actions installed Chromium, Firefox and WebKit, then passed the complete Playwright workflow.

**Production smoke:** After PR #1 merged as `de9f6a2`, Vercel reported the production deployment complete and the public site returned HTTP 200. Five repository synthetic requests produced 1 historical-label match, 1 different classification and 3 AI-unavailable fallbacks. The deterministic fallback remained usable. Targets are not human-reviewed truth, and production AI reliability remains incomplete.

The current judge evidence is in [ROUND2_VERIFICATION_REPORT.md](ROUND2_VERIFICATION_REPORT.md), [ROUND2_FEATURE_MATRIX.md](ROUND2_FEATURE_MATRIX.md), [ROUND2_DEMO_GUIDE.md](ROUND2_DEMO_GUIDE.md), and [screenshots/round2/](screenshots/round2/). PR #1 was merged to `main` as `de9f6a2`. Clean install, 243 tests, lint, build, dependency audit, and GitHub CI across Chromium/Firefox/WebKit passed. The production deployment completed and returned HTTP 200. The preview app redirects to SSO; post-deploy smoke found intermittent AI unavailability, and production AI behavior remains an external limitation.

## Phase 9–10 — Release and independent final review

**Status:** Completed for repository-controlled work; external provider diagnostics and human review of fixture labels remain limited.

**Implemented:** Merged PR #1 to `main`; reconciled the latest upstream `930a399`; preserved local-first extraction and added regressions for evidence-category mismatch, shipping exclusions, clause-local uncertainty, budget ranges, feature/type confusion and deferred scope. Updated the feature matrix, demo guide, verification report, development report and persistent `.agent/` status.

**Verification:** 243 unit/integration tests across 28 files; lint, production build and dependency audit passed. GitHub Actions `verify` passed, including browser installation and Playwright 15/15 across Chromium, Firefox and WebKit. Vercel reported production deployment complete. The public site returned HTTP 200 with security headers. Post-deploy live-check ran five synthetic fixtures: one matched historical expectations, one differed and three used rules-only fallback; the command returned exit 1 because the reference oracle did not match four cases.

**Remaining issues:** NVIDIA NIM availability was intermittent during smoke; access to Vercel/provider diagnostics is unavailable in this session. The Vercel preview redirects to SSO. Historical fixture labels are not independently reviewed. Earlier Lighthouse and axe lab results were not rerun against the final deployed build; no field or screen-reader study was performed. CI runtime maintenance commit `8a0f847` upgraded checkout, setup-node and upload-artifact to Node 24 releases; the full workflow passed and the deprecation warning is resolved.

**Commit:** PR merge `de9f6a21593083ec3fe38acad359819c0ff07bf9` (source head `73478d0`).

**Evidence-based quality assessment:** 8/10. Core workflows, regression coverage, privacy fallback and production deployment have strong automated and release evidence. The score is held below 9 by intermittent production AI unavailability, an SSO-gated preview, and lack of human-reviewed extraction labels or real-user studies.

## Final release hardening — 2026-12-13

**Status:** Merged to `main`; Vercel deployment and public production HTTP smoke verified.

**Findings and fixes:** Reproduced and fixed three P1 engine defects: website-performance “faster” misclassified as delivery timing; explicit fixed-budget-to-flexible revision ignored; “not only” treated as scope exclusion. Hardened the NIM path with a single bounded retry for selected transient failures, `Retry-After` support within the route budget, permanent-error non-retry, safe all-rejected fallback, partial-drop propagation, local-keyword preservation and request-content-free diagnostic events.

**Files changed:** `api/extract.js`; `src/engine/{analyse,facts,labeller,replyLoop}.js`; API/engine tests and a new Playwright judge journey; separate evaluation fixtures/runner/results; `README.md`, `DEVELOPMENT_REPORT.md`, Round 2 reports and AI log; screenshots; final editable PPTX/PDF; persistent `.agent/` records.

**Tests executed and results:** `npm ci` passed with 234 installed/235 audited and no peer/deprecation warning; `npm test` — 253 passed across 29 files; ESLint 10.17 `npm run lint` passed; `npm run build` passed (250.82 kB JS, 79.82 kB gzip; 20.64 kB CSS, 4.80 kB gzip); `npm audit --audit-level=high` — 0 vulnerabilities; `npm run evaluate:round2` — 14 agent-reviewed synthetic cases, 56/56 category agreement, 23/23 evidence checks, 8/8 risk bands, 3/3 scope cases, 1/1 reply/undo, 2/2 unsupported proposal cases. Local Chromium/Firefox passed 12/12; PR and main GitHub Actions passed all checks and 18/18 E2E across Chromium, Firefox and WebKit. `git diff --check` passed.

**Presentation:** `BriefReady_International_Final_Editable.pptx` and `BriefReady_International_Final_Editable.pdf` render to exactly 15 slides/pages. The client-brief slide contains a current authentic browser screenshot. Stale fuzzy-match, dependency and test-count claims were corrected. All three complete Round 3 systems remain future commitments.

**Production and blockers:** PR #2 merged as `dabe13c399698a3b5946d6666ed6cb7288b388fb`; GitHub recorded Vercel deployment success for that commit and the production alias returned HTTP 200. One bounded five-request smoke produced 1 AI refinement and 4 rules-only fallbacks. Two of five exactly matched historical status/risk labels; one refined case matched and three fallback cases differed, while one fallback matched. Targets are not human-reviewed truth. Authorized Vercel/NVIDIA diagnostics are unavailable, so the provider-side cause remains undiagnosed. Human-reviewed labels and freelancer studies remain open.

**Commit and next phase:** Source commit `75eaedd67adae5f422e2f478a9fa763399a6e206`; PR #2 merged to `main` as `dabe13c399698a3b5946d6666ed6cb7288b388fb`. GitHub Actions passed on PR and main. Vercel reported the deployment completed; public production was smoke-tested. Remaining work is external diagnosis of intermittent NIM availability and human evaluation; the preview URL remains SSO-gated.

**Independent quality assessment:** 7.5/10. The verified code has focused regression coverage, strong local/CI gates, a functional privacy-preserving fallback and a successful production deployment. The score is limited by the production sample’s 1/5 optional AI refinement rate, unavailable provider diagnostics, the SSO-gated preview and the lack of independent human labels/usability sessions. The five historical fixture outcomes are not treated as accuracy ground truth.
