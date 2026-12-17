# Benchmark results

Measured with `npm run evaluate:frozen` on the current working tree:

| Metric | Initial runner baseline | Current |
|---|---:|---:|
| Requests | 1,000 | 1,000 |
| Assertions | 13,025 | 13,025 |
| Passing assertions | 12,095 | 12,904 |
| Failed assertions | 930 | 121 |
| Assertion accuracy | 92.86% | 99.07% |
| Fully passing requests | 673 | 955 |
| Failed requests | 327 | 45 |
| Request-level accuracy | 67.3% | 95.5% |

The initial number is the first execution using the checked-in runner methodology during this work, not the historical 56.5% request-level result. Earlier reports used a different assertion/evidence-anchor method and are not directly comparable. Current detailed, machine-readable failures are in `evaluation/frozen-1000-results.json`.

The 99% assertion target is met; the 99% request target is not. Several failures are caused by questionable synthetic expectations about explicit scope. The full expected values are retained unchanged.
