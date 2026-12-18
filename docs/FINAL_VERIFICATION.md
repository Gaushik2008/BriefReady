# Final verification

Candidate verification was run locally on `main` before the deadline release.

| Check | Result |
|---|---:|
| Unit tests | 503 / 503 passed |
| Lint | Passed |
| Production build | Passed |
| Round 2 evaluation | 56 / 56 status matches; 23 / 23 valid evidence quotes; 8 / 8 risk matches |
| Round 3 evaluation | 19 / 20; one disputed bounded-budget label (R3-016) |
| Frozen original benchmark after provider-only changes | 12,907 / 13,025 assertions; 948 / 1,000 requests |
| Adjudicated v3 benchmark | 13,011 / 13,011, agent-reviewed labels only |
| Development cycle 5 | 598 / 598; not an independent holdout |
| Chromium E2E | 51 / 51 |
| Firefox E2E | 51 / 51 |
| `npm audit` | Zero reported vulnerabilities |
| WebKit | Not run; required host libraries are unavailable |

The prior GitHub/Vercel release baseline is recorded in `docs/FINAL_RELEASE_REPORT.md`. Provider hardening was tested against mocked NIM responses only before this candidate push. It did not change offline extraction or expected frozen benchmark outputs; the benchmark was rerun and remained unchanged.

Frozen request accuracy below 99%, Round 3 at 19/20 (bounded-budget label disagreement), incomplete independent holdout/live NVIDIA evaluation, and unavailable WebKit were explicitly waived for the deadline release. No claim of independent validation or 100% real-world accuracy is made.
