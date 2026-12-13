# Verification ledger

| Check | Scope / command | Result | Evidence / limitation |
|---|---|---|---|
| Release unit/integration | `npm test` | 226 passed | `f1bfe05` tree; rerun after integration |
| Release browser | `npm run test:e2e -- --project=chromium` | 4 passed | Latest review-fix run; rerun after integration |
| Cross-browser | Chromium + Firefox | 8 prior scenarios passed | WebKit could not run on available host |
| Lint | `npm run lint` | Passed | `f1bfe05` tree; rerun after integration |
| Production build | `npm run build` | Passed | 245.00 kB JS (78.22 kB gzip), 21.72 kB CSS (5.00 kB gzip); rerun after integration |
| Dependency audit | `npm audit --audit-level=high` | Passed, zero advisories at prior check | Re-run against final lockfile |
| Accessibility | axe 4.14.1 on checked desktop/mobile landing states and five tabs | Zero reported violations | Automated check is not screen-reader certification |
| Lighthouse | Mobile lab run | 100 / 100 / 100 / 100 | Perf / a11y / best practices / SEO; LCP 1.357 s, CLS 0, TBT 0 ms; not field data |
| GitHub PR / Vercel | PR #1 | Checks and build green | Preview requires SSO; app itself not browser verified there |
| Production historical live-check | 5 synthetic references | 2 matched, 2 differed, 1 used AI fallback | Requires human evaluation; no confidential inputs |

## Current main integration verification (2026-12-13)

| Check | Exact command / method | Result | Evidence / limitation |
|---|---|---|---|
| Unit/integration | `npm test` | 240 passed across 27 test files | Includes all four fresh logic regressions and API provider-tuning test |
| Static analysis | `npm run lint` | Passed | |
| Production bundle | `npm run build` | Passed | JS 248.43 kB (79.23 kB gzip); CSS 20.64 kB (4.80 kB gzip) |
| Dependencies | `npm audit --audit-level=high` | 0 vulnerabilities | Network access granted to registry |
| Chromium workflows | `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome npm run test:e2e -- --project=chromium` | 5 passed | Full 390/1280 workflows, failure recovery, width matrix, conflict/scope flow |
| Firefox workflows | `E2E_ALL_BROWSERS=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome npm run test:e2e -- --project=firefox` | 5 passed | Same scenarios |
| WebKit workflows | `E2E_ALL_BROWSERS=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome npm run test:e2e -- --project=webkit` | Blocked | Playwright could not launch: missing `libicu74`, `libevent-2.1-7t64`, `libavif16` |
| Public production reference check | `npm run live-check -- https://brief-ready-xi-teal.vercel.app/` | 2/5 historical matches; 1 differs; 2 AI unavailable | Exit 1 reflects fixture mismatches. Fallback remained available. No secrets or user text used. |

`npm ci` was run successfully before the current integrated verification. A parallel Chromium/Firefox attempt collided on the shared preview port 4173; the sequential reruns listed above both passed. No test result is inferred from the failed concurrent invocation.

Candidate `90bcbe1` (integrating latest main through `930a399`) passed 243 unit/integration tests, lint, build, audit, Chromium/Firefox 5/5 each, fresh GitHub `verify`, Vercel deployment, and Vercel Preview Comments. CI installed Chromium, Firefox, and WebKit and passed Playwright 15/15. PR #1 merged as `de9f6a2`; its production Vercel status succeeded. The public site returned HTTP 200 with security headers. Post-deploy smoke: 1/5 historical matches, 1 classification difference, and 3 AI-unavailable fallbacks. Preview redirects to SSO. Historical labels are not human-reviewed ground truth.

CI maintenance commit `8a0f847` upgrades checkout/setup-node/upload-artifact to Node 24 runtimes. Its GitHub workflow passed all checks and Playwright 15/15; the previous Node 20 deprecation warning no longer appears.

Never upgrade a check to production-verified without testing that exact deployed application and workflow.
