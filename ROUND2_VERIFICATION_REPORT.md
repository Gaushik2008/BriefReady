# BriefReady Round 2 verification report

**Verification snapshot:** 2026-12-13. Release PR [#2](https://github.com/Gaushik2008/BriefReady/pull/2) merged as `dabe13c399698a3b5946d6666ed6cb7288b388fb`; GitHub Actions and Vercel both reported success for the release. The production alias returned HTTP 200 and was exercised with the repository’s five synthetic requests. The earlier `de9f6a2` smoke is retained as separate historical evidence.

## Findings and fixes in the release

Three reproducible engine defects were fixed with regression tests:

- A model quote containing “faster” for website performance could mark the delivery deadline Unclear. Such a claim is now rejected unless delivery-time context supports it.
- An explicit “Actually, the budget is flexible” reply could not replace a previous confirmed budget with an Unclear decision. It now records an auditable, undoable change and risk/readiness recompute from current state.
- “Not only payments, but also an admin dashboard” incorrectly excluded payments. “Not only” and “not just” are treated additively while ordinary exclusions remain exclusions.

AI request handling now retries once, at most, for selected transient upstream statuses or network `TypeError`s. It observes `Retry-After` within the total timeout, does not retry authentication/validation or timeout failures, and returns generic provider error codes. Metadata-only events include request ID, outcome, attempt count, upstream status and elapsed time; request text, prompts, credentials and raw provider bodies are excluded. A successful response with no accepted items when proposals were rejected is now treated as invalid and uses the local fallback. Partial rejected-item counts reach the UI while local keyword clues are preserved.

## Verification results

| Command / method | Result |
|---|---|
| `npm ci` | Final clean install passed; 234 packages installed, 235 audited. No ESLint deprecation or peer-resolution warning. |
| `npm test` | **253 passed, 29 files** |
| `npm run evaluate:round2` | 14 agent-reviewed synthetic cases; 56/56 request-category comparisons agree; 23/23 expected evidence checks valid; 8/8 risk-band matches; scope 3/3, budget revision/undo 1/1, unsupported proposals 2/2. Labels are not human-reviewed ground truth and no live AI calls were made. |
| `npm run lint` | Passed on final candidate with ESLint 10.17.0 |
| `npm run build` | Passed; 250.82 kB JS (79.82 kB gzip), 20.64 kB CSS (4.80 kB gzip) |
| `npm audit --audit-level=high` | Final candidate passed; zero vulnerabilities |
| Chromium Playwright | **6/6 passed locally**, including the three-reply judge journey and responsive matrix at 9 widths |
| Firefox Playwright | **6/6 passed locally**, including the three-reply judge journey and responsive matrix at 9 widths |
| WebKit Playwright | **6/6 passed in GitHub Actions**; local launch remains blocked by missing Ubuntu runtime libraries |
| GitHub Actions | PR #2 and merged `main` commit both passed: clean install, lint, 253 tests, build, audit and **18/18 E2E across all three browsers** |
| Production deployment | Vercel reported success for `dabe13c`; public production alias returned HTTP 200 after merge |
| Production AI smoke | Five synthetic requests on `dabe13c`: **1/5 AI-refined, 4/5 rules-only fallback**. Exact historical label/risk agreement was 2/5; one refined output matched, three fallbacks differed, and one fallback matched. Historical labels are not human-reviewed truth. |
| `git diff --check` | Passed |

The historical five-request fixture set and expected labels remain unchanged. The newly added evaluation set is separate and explicitly marked agent-reviewed, with human review pending. It tests deterministic merging/validation, scope classification, reply state, evidence validity and risk-band agreement; it does **not** estimate NVIDIA model accuracy or production availability.

## Screenshots and presentation

Browser captures from the release workflow are in [`screenshots/round2/`](screenshots/round2/), including `landing-320.png`, `results-390.png`, `results-1280.png` and `client-brief-1280.png`. The editable PowerPoint and generated PDF each contain exactly 15 slides. The client-brief slide includes an authentic local browser screenshot from the deployed source commit. Presentation metrics reflect the merged release and preserve all three Round 3 commitments.

## Production and external blockers

- Authorized Vercel/NVIDIA dashboard diagnostics were not available. The intermittent provider cause (credentials/model configuration, throttling, provider failure or latency) cannot be identified without sanitized provider/function status logs. The latest five-case production smoke still shows significant AI unavailability; local fallback continued to work.
- Vercel preview is Ready but redirects to SSO, so preview UI interaction could not be independently performed. Production is public, deployed and smoke-tested.
- Human-reviewed extraction labels and freelancer usability sessions remain unavailable.
- The exact merged candidate passed all 18 CI browser scenarios across Chromium, Firefox and WebKit, including the complete reply/undo/export journey. Local WebKit remains blocked before launch by host libraries.

## Reproduction

```bash
npm ci
npm test
npm run evaluate:round2
npm run lint
npm run build
npm audit --audit-level=high
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome E2E_ALL_BROWSERS=1 npm run test:e2e -- --project=chromium --project=firefox
```

Run `E2E_ALL_BROWSERS=1 npm run test:e2e` after installing Chromium, Firefox and WebKit. `npm run live-check -- https://<authorized-deployment>` sends the repository’s five synthetic requests to the selected deployment; use it only when authorized and label the result with the exact deployed commit.
