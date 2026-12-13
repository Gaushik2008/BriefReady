# BriefReady Round 2 verification report

**Snapshot:** PR #1 merged to `main` as `de9f6a2` on 2026-12-13. Vercel reported production deployment complete; the public site returned HTTP 200. This report includes post-deploy synthetic smoke results.

## Findings and fixes

Independent audits found four reproducible logic defects: a verbatim but neutral quote could support the wrong AI decision; explicit shipping exclusions appeared included; sentence-wide uncertainty hid a separate definite payment addition; and a budget range looked contradictory. Fixes added source-category checks, excluded topic states, clause-local scope classification, and range-aware budget conflict grouping. The audit’s proposed readiness-action defect was checked and not reproduced: next actions already use each dimension’s conflict-specific action.

The branch reconciliation also uncovered a small mobile overflow from the new request header controls and reset retaining the previous request text. Wrapping and 44px-minimum controls fixed overflow; remounting the input on reset clears the prior request. Invalid or failed AI refinement now leaves the instant result intact. Malformed successful API payloads fall back safely.

The latest upstream main commit exposed two additional Round 2 defects during a demo: feature terms in a client reply could replace the project type, and a feature deferred to a later phase remained current scope. Both upstream fixes and their focused regressions are integrated and pass locally. Deferred items now remain visible as later-phase scope and are removed from the current brief.

## Verification commands and results

| Command / method | Result |
|---|---|
| `npm test` | 243 passed, 28 files |
| `npm run lint` | Passed |
| `npm run build` | Passed; 249.80 kB JS (79.47 kB gzip), 20.64 kB CSS (4.80 kB gzip) |
| `npm audit --audit-level=high` | Passed; zero vulnerabilities |
| `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome npm run test:e2e -- --project=chromium` | 5 passed |
| `E2E_ALL_BROWSERS=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome npm run test:e2e -- --project=firefox` | 5 passed |
| GitHub Actions `verify` | Passed on the merged PR head | Clean install, lint, 243 tests, build, dependency audit; Playwright passed 15/15 scenarios across Chromium, Firefox and WebKit |
| Local WebKit run | Blocked at browser launch: host lacks `libicu74`, `libevent-2.1-7t64`, and `libavif16` | Remote CI installed WebKit and passed the full Playwright workflow |
| `git diff --check` | Passed after removing trailing whitespace |
| `npm run live-check -- https://brief-ready-xi-teal.vercel.app/` (after production promotion) | 1 of 5 matched historical expected labels, 1 differed, 3 used AI-unavailable fallback. Exit status 1 because 4 did not match the static oracle. |

The post-deploy smoke check sent only the repository’s five public synthetic requests. The production endpoint is reachable and the rules fallback returned usable results. Three requests could not be refined by AI, and one classification differed from the historical target. Production AI reliability and classification quality are **not fully verified**. The reference labels are not human-reviewed ground truth, so a difference is evidence for review rather than automatically a defect.

## Screenshots

Authentic screenshots from the browser run are in [`screenshots/round2/`](screenshots/round2/): `before.png`, `landing-320.png`, `results-390.png`, and `results-1280.png`. The “before” image is the original deployed UI capture; the others are from the integrated local release candidate.

## Deployment and blockers

PR #1 was merged to `main` at `de9f6a2` after local checks and fresh GitHub/Vercel checks passed. Vercel reported the production deployment complete; the public site returned HTTP 200 and supplied the configured security headers. The Vercel preview redirects to SSO, so it could not be manually reviewed. Production model availability and independently reviewed quality labels remain external limitations.

## Next steps

For follow-up, inspect provider configuration/telemetry through authorized Vercel/NVIDIA access without reading client request bodies, and evaluate the five synthetic fixtures with human-reviewed expected classifications. Do not implement Round 3 commitments as part of this release.
