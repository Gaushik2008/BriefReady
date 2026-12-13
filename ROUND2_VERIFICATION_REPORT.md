# BriefReady Round 2 verification report

**Verification snapshot:** 2026-12-13. The current deployed `main` baseline is `64bf975`; the release-hardening changes in this worktree are on `feature/final-release-hardening` and are **not yet deployed**. The older production AI smoke is from the `de9f6a2` release and is not evidence of behavior on `64bf975` or this candidate.

## Findings and fixes in this candidate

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
| Chromium Playwright | **6/6 passed**, including the three-reply judge journey and responsive matrix at 9 widths; used `/usr/bin/google-chrome` |
| Firefox Playwright | **6/6 passed**, including the three-reply judge journey and responsive matrix at 9 widths |
| WebKit Playwright | Binary downloaded; all six cases blocked before launch because this host lacks `libicu74`, `libevent-2.1-7t64`, and `libavif16` |
| GitHub Actions | Latest recorded main run passed before this candidate; candidate workflow pending push |
| Production HTTP | Public production returned HTTP 200 on the deployed baseline; candidate is not deployed |
| Production AI | Last recorded smoke after `de9f6a2`: 2/5 refined, 3/5 fell back; among refined outputs 1 matched and 1 differed from historical labels. Labels were not reviewed ground truth. `64bf975` has not been re-smoked. |
| `git diff --check` | Passed |

The historical five-request fixture set and expected labels remain unchanged. The newly added evaluation set is separate and explicitly marked agent-reviewed, with human review pending. It tests deterministic merging/validation, scope classification, reply state, evidence validity and risk-band agreement; it does **not** estimate NVIDIA model accuracy or production availability.

## Screenshots and presentation

Current browser captures from the candidate workflow are in [`screenshots/round2/`](screenshots/round2/), including `landing-320.png`, `results-390.png`, `results-1280.png` and `client-brief-1280.png`. The editable PowerPoint and generated PDF each contain exactly 15 slides. The client-brief slide includes an authentic local browser screenshot. Presentation metrics distinguish current local verification from the deployed baseline and preserve all three Round 3 commitments.

## Production and external blockers

- Authorized Vercel/NVIDIA dashboard diagnostics were not available. The intermittent provider cause (credentials/model configuration, throttling, provider failure or latency) cannot be identified without sanitized provider/function status logs.
- Vercel preview remains SSO-gated. No new preview or production deployment has been verified.
- Human-reviewed extraction labels and freelancer usability sessions remain unavailable.
- Candidate Chromium and Firefox each passed all six scenarios, including the complete reply/undo/export journey. Local WebKit is blocked before launch by host libraries. Candidate CI remains pending push; CI from the deployed baseline is not substituted for a candidate run.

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
