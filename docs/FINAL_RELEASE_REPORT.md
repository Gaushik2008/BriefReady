# Final release report

## Release candidate

- Repository: `Gaushik2008/BriefReady`; branch: `main`.
- Starting comparison checkpoint: `33991a8`; selected source candidate: `02c8e59` plus verified local corrections.
- The selected candidate adds explicit automation classification and fixes additional extraction and quoted-request cases. It is semantically broader than `33991a8`, although it scores lower against older frozen labels.
- Source release commit: `8470e924e4cd9f538720c1097815662a70edc32a`, following provider recovery commit `11514a12166dc2cf094e131f02caf5b2a29ceb9c`. GitHub Actions passed for source release run [50217964452](https://github.com/Gaushik2008/BriefReady/actions/runs/50217964452). Documentation updates to this report are pending a follow-up commit.
- Vercel served the candidate's exact production JS/CSS asset hashes after the push. Production URL: https://brief-ready-xi-teal.vercel.app/ .

## Measured results

| Check | Result |
|---|---:|
| Frozen benchmark assertions | 12,907 / 13,025 (99.09%) |
| Frozen full requests | 948 / 1,000 (94.8%); 52 failed |
| `33991a8` frozen baseline | 12,927 / 13,025 (99.25%); 966 / 1,000 (96.6%) |
| Agent-adjudicated v3 | 13,011 / 13,011; 1,000 / 1,000. Agent-reviewed labels, not independent human validation |
| Cycle-5 development set | 598 / 598; tuned during development, not an independent holdout |
| Unit tests | 504 / 504 |
| Round 2 | 56 / 56 statuses; evidence 23 / 23; risk 8 / 8 |
| Round 3 | 19 / 20 |
| Chromium E2E | 51 / 51 |
| Firefox E2E | 51 / 51 |
| Lint / build / dependency audit | Passed / passed / zero reported vulnerabilities |

Provider hardening adds model-specific direct-answer defaults for Nemotron 3.5 Lightning and Nemotron 3 Ultra, plus one bounded output-budget recovery on a length stop. Provider-contract regressions pass 45/45; unit suite 504/504. On a five-request production fixture check after this deployment, all five returned AI-backed results without fallback, but only 2/5 matched the fixture's statuses and risk. Three differed; this small repeated fixture sample is not an independent or representative semantic benchmark. The exact Vercel model ID was not inspected. The historical truncation mechanism remains probable, not confirmed.

The 18-request decrease from the `33991a8` frozen score is primarily due to the explicit `automation` project type: 20 cases previously labelled as generic `app` no longer match. The newer category is retained as a supported project type; frozen expectations remain unchanged. Other classifier changes reduce some mismatches. The original benchmark is synthetic and its request-level target is waived for this deadline release.

R3-016 remains disputed: its bounded budget range (`$500` to `$800`) is labelled confirmed by Round 3, while Round 2 treats a range without one committed amount as unclear. The deterministic behavior preserves the ambiguity; this is not a known critical defect.

## Limitations and release checks

- Independent holdout: incomplete. Cycle-5 is development data, not an independent holdout. No independent accuracy claim is made.
- Live NVIDIA inference: five production fixture requests were checked after the latest deployment. All returned AI-backed results without fallback; 2/5 matched fixture statuses and risk, while 3 differed. This small, repeated sample is not a representative semantic benchmark. The configured Vercel model ID was not inspected.
- WebKit: unavailable because host libraries are missing (`libicu74`, `libevent-2.1-7t64`, `libavif16`).
- Production Chromium smoke journey: passed the Round 3 browser workflow against the deployed URL, including requirement replies, persistence, feasibility, scenario comparison, version history, restore, exports, and approval document generation. One initial run timed out at the test's 5-second assertion setting while production inference was pending; it passed when the assertion timeout was extended.
- The earlier direct production `/api/extract` probe returned `code: truncated`. After bounded recovery and Nemotron reasoning-control changes, no truncation was observed in the five-request production sample. The historical cause remains probable, not confirmed, and five requests do not establish a permanent fix.
- Candidate push and CI are verified. Production `/api/health` returned HTTP 200 and the deployed app returned five AI-backed analyses; exact deployed commit metadata was not independently obtained.
