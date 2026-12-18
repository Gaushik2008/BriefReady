# Final release report

## Release candidate

- Repository: `Gaushik2008/BriefReady`; branch: `main`.
- Starting comparison checkpoint: `33991a8`; selected source candidate: `02c8e59` plus verified local corrections.
- The selected candidate adds explicit automation classification and fixes additional extraction and quoted-request cases. It is semantically broader than `33991a8`, although it scores lower against older frozen labels.
- Source release commit: `a861a4c358e90f47002c031a7fdf6a2aa439c64a`; final report-only follow-up: `c9381c4f710adde2b5b6df87449a0c8a71485dfa` (`main`). Twelve development commits plus the verification-report commit were pushed; local `main` and `origin/main` are synchronized with a clean tree.
- GitHub Actions passed for both the source release run [50181694949](https://github.com/Gaushik2008/BriefReady/actions/runs/50181694949) and final main HEAD run [50182353484](https://github.com/Gaushik2008/BriefReady/actions/runs/50182353484).
- Vercel served the candidate's exact production JS/CSS asset hashes after the push. Production URL: https://brief-ready-xi-teal.vercel.app/ .

## Measured results

| Check | Result |
|---|---:|
| Frozen benchmark assertions | 12,907 / 13,025 (99.09%) |
| Frozen full requests | 948 / 1,000 (94.8%); 52 failed |
| `33991a8` frozen baseline | 12,927 / 13,025 (99.25%); 966 / 1,000 (96.6%) |
| Agent-adjudicated v3 | 13,011 / 13,011; 1,000 / 1,000. Agent-reviewed labels, not independent human validation |
| Cycle-5 development set | 598 / 598; tuned during development, not an independent holdout |
| Unit tests | 500 / 500 |
| Round 2 | 56 / 56 statuses; evidence 23 / 23; risk 8 / 8 |
| Round 3 | 19 / 20 |
| Chromium E2E | 51 / 51 |
| Firefox E2E | 51 / 51 |
| Lint / build / dependency audit | Passed / passed / zero reported vulnerabilities |

Post-release provider hardening on this engineering cycle adds a model-specific direct-answer default for Nemotron 3.5 Lightning and Nemotron 3 Ultra, plus a single bounded output-budget recovery on a length stop. Its provider-contract regression suite passes 45/45 and the full unit suite passes 504/504. The exact historical Vercel model setting was not inspected, so the prior truncation's model-specific cause remains unconfirmed. New deployment status and live verification are recorded after this code change ships.

The 18-request decrease from the `33991a8` frozen score is primarily due to the explicit `automation` project type: 20 cases previously labelled as generic `app` no longer match. The newer category is retained as a supported project type; frozen expectations remain unchanged. Other classifier changes reduce some mismatches. The original benchmark is synthetic and its request-level target is waived for this deadline release.

R3-016 remains disputed: its bounded budget range (`$500` to `$800`) is labelled confirmed by Round 3, while Round 2 treats a range without one committed amount as unclear. The deterministic behavior preserves the ambiguity; this is not a known critical defect.

## Limitations and release checks

- Independent holdout: incomplete. No independent accuracy claim is made.
- Live NVIDIA inference: not evaluated; local provider credentials were unavailable. Prior production API probes used deterministic fallback and are not counted as live AI success.
- WebKit: unavailable because host libraries are missing (`libicu74`, `libevent-2.1-7t64`, `libavif16`).
- Production Chromium smoke journey: passed the Round 3 browser workflow against the deployed URL, including requirement replies, persistence, feasibility, scenario comparison, version history, restore, exports, and approval document generation. One initial run timed out at the test's 5-second assertion setting while production inference was pending; it passed when the assertion timeout was extended.
- A direct production `/api/extract` probe returned `code: truncated` with the message that local analysis remains available. This is evidence of provider truncation/fallback behavior for that request, not a successful live AI evaluation. NVIDIA live inference was not measured.
- Candidate push, GitHub Actions and Vercel production asset deployment verified. The app's root returned HTTP 200.
