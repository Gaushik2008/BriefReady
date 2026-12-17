# Final verification

Candidate verification was run locally on `main` before the deadline release.

| Check | Result |
|---|---:|
| Unit tests | 500 / 500 passed |
| Lint | Passed |
| Production build | Passed |
| Round 2 evaluation | 56 / 56 status matches; 23 / 23 valid evidence quotes; 8 / 8 risk matches |
| Round 3 evaluation | 19 / 20; one disputed bounded-budget label (R3-016) |
| Frozen original benchmark | 12,907 / 13,025 assertions; 948 / 1,000 requests |
| Adjudicated v3 benchmark | 13,011 / 13,011, agent-reviewed labels only |
| Development cycle 5 | 598 / 598; not an independent holdout |
| Chromium E2E | 51 / 51 |
| Firefox E2E | 51 / 51 |
| `npm audit` | Zero reported vulnerabilities |
| WebKit | Not run; required host libraries are unavailable |

GitHub Actions passed on release commit `a861a4c358e90f47002c031a7fdf6a2aa439c64a` (run 50181694949). Vercel served the candidate's built asset hashes, and a production Chromium journey passed through persistent project revisions, scenario simulation, restore, and approval export. The production extraction endpoint returned an explicit truncated-response error and disclosed local analysis fallback. This is not live AI success.

Frozen request accuracy below 99%, Round 3 at 19/20 (bounded-budget label disagreement), incomplete independent holdout/live NVIDIA evaluation, and unavailable WebKit were explicitly waived for the deadline release. No claim of independent validation or 100% real-world accuracy is made.
