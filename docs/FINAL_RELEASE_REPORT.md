# Final release report

## Release candidate

- Repository: `Gaushik2008/BriefReady`; branch: `main`.
- Starting comparison checkpoint: `33991a8`; selected source candidate: `02c8e59` plus verified local corrections.
- The selected candidate adds explicit automation classification and fixes additional extraction and quoted-request cases. It is semantically broader than `33991a8`, although it scores lower against older frozen labels.
- Direct push and production deployment are authorized under the deadline exception. Final commit, CI and deployment status must be filled after release.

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
| Firefox E2E | Pending final run |
| Lint / build / dependency audit | Passed / passed / zero reported vulnerabilities |

The 18-request decrease from the `33991a8` frozen score is primarily due to the explicit `automation` project type: 20 cases previously labelled as generic `app` no longer match. The newer category is retained as a supported project type; frozen expectations remain unchanged. Other classifier changes reduce some mismatches. The original benchmark is synthetic and its request-level target is waived for this deadline release.

R3-016 remains disputed: its bounded budget range (`$500` to `$800`) is labelled confirmed by Round 3, while Round 2 treats a range without one committed amount as unclear. The deterministic behavior preserves the ambiguity; this is not a known critical defect.

## Limitations and release checks

- Independent holdout: incomplete. No independent accuracy claim is made.
- Live NVIDIA inference: not evaluated; local provider credentials were unavailable. Prior production API probes used deterministic fallback and are not counted as live AI success.
- WebKit: unavailable because host libraries are missing (`libicu74`, `libevent-2.1-7t64`, `libavif16`).
- Production UI smoke checks and expected deployed commit: pending after Vercel deployment.
- GitHub Actions for the release commit: pending push.
