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

Frozen request accuracy, independent holdout, live NVIDIA inference, WebKit, CI for the release commit and deployed production workflows were not established at this point. The repository owner waived the benchmark and provider/browser limitations for this deadline release. CI and deployment results must be appended after the push.
