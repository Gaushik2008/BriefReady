# BriefReady development report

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
- [ ] Verify the clean release candidate and attempt PR/preview.
- [ ] Perform independent review and rerun targeted checks.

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

The development screenshots are available on the working machine at `/tmp/briefready-before.png`, `/tmp/briefready-after.png`, `/tmp/briefready-mobile.png`, and `/tmp/briefready-results-mobile.png`. The local mobile Lighthouse scores after changes were 100 Performance, 100 Accessibility, 100 Best Practices, and 100 SEO; LCP 1.357 s, CLS 0, TBT 0 ms. These are lab results, not field data. Axe reported zero automated violations on the checked landing states and five mobile workspace tabs. No real-user study, screen-reader certification, physical-device testing, or verified NVIDIA provider run was available. The production website was not changed; release remains a draft PR for review.

The independent review found and fixed eight concrete correctness issues (seven evidence/reply/draft findings plus a quota-window Retry-After defect). Final local verification passed 226 unit/integration tests, 4 current Chromium browser scenarios, and the earlier 8-scenario Chromium/Firefox browser run. Lint, production build, and dependency audit passed. GitHub Actions `verify` and Vercel's deployment status succeeded for the pushed branch; the PR is draft and has a clean merge state. Vercel created a Ready preview, but its URL redirects to SSO, preventing unauthenticated browser verification. Independent quality assessment: **8/10**. The remaining gap is externally controlled verification (preview credentials/provider behavior, local WebKit and real-user/field measurements), not a claimed production release.

An adjacent Ecosystem checkout was also verified without editing it: committed snapshot `eaf8e86` passed 130 Python tests and six Node tests. Its working tree was clean at the time of inspection; the report records its own phase 12. This verification is separate from the BriefReady PR.

## Round 2 integration on current main

The feature branch was reconciled with `origin/main` at `21cdc37`, which had introduced instant local analysis and optional AI refinement after the original release branch point. The merge keeps the quick read local, AI refinement opt-in, validated provider payloads and the earlier evidence, rate-limit, draft-preservation and undo fixes. A replacement request is validated before confirmation; a failed refinement keeps the already-visible local result.

Three read-only independent audits found four reproducible defects: category-neutral verbatim quotes could confirm an unrelated AI decision; explicit shipping exclusion could appear included; sentence-wide uncertainty could hide a definite second scope change; and a valid budget range could be interpreted as contradictory amounts. These are fixed with regressions. The proposed readiness action issue was inspected and did not reproduce. The integration also fixed a 320px overflow from the request controls, made them at least 44px tall, cleared the input after starting over, and adjusted the skip link to target the request field on the landing page.

**Current verification:** `npm test` passed 240 tests (27 files); `npm run lint`, `npm run build`, and `npm audit --audit-level=high` passed with zero vulnerabilities. The build is 248.43 kB JS (79.23 kB gzip) and 20.64 kB CSS (4.80 kB gzip). Five Chromium and five Firefox browser scenarios passed, including widths 320, 375, 390, 430, 768, 1024, 1280, 1440, and 1920 across five tabs. WebKit could not start because host libraries `libicu74`, `libevent-2.1-7t64`, and `libavif16` are missing.

**Production smoke:** The current public endpoint was exercised with five synthetic reference requests. Two matched the old target labels, one returned a different classification, and two used the deterministic fallback after AI unavailability. The fallback stayed usable. These targets are not human-reviewed truth, and current production AI reliability remains incomplete. No production deployment was triggered by this work.

The current judge evidence is in [ROUND2_VERIFICATION_REPORT.md](ROUND2_VERIFICATION_REPORT.md), [ROUND2_FEATURE_MATRIX.md](ROUND2_FEATURE_MATRIX.md), [ROUND2_DEMO_GUIDE.md](ROUND2_DEMO_GUIDE.md), and [screenshots/round2/](screenshots/round2/). The final local candidate passed a clean install, 240 tests, lint, build, dependency audit, and five browser scenarios each in Chromium and Firefox. Commit/push and fresh remote CI/preview verification remain before any main-branch release; production AI reliability is an external limitation.
