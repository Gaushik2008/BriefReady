# Benchmark results

Measured with `npm run evaluate:frozen` on the current working tree:

| Metric | Initial runner baseline | Current |
|---|---:|---:|
| Requests | 1,000 | 1,000 |
| Assertions | 13,025 | 13,025 |
| Passing assertions | 12,095 | 12,927 |
| Failed assertions | 930 | 98 |
| Assertion accuracy | 92.86% | 99.25% |
| Fully passing requests | 673 | 966 |
| Failed requests | 327 | 34 |
| Request-level accuracy | 67.3% | 96.6% |

The initial number is the first execution using the checked-in runner methodology during this work, not the historical 56.5% request-level result. Earlier reports used a different assertion/evidence-anchor method and are not directly comparable. Current detailed, machine-readable failures are in `evaluation/frozen-1000-results.json`.

The original frozen benchmark meets the 99% assertion target; it does not meet the 99% request target. Some remaining disagreements are demonstrably mislabeled, including explicit API inventory and order-tracking scope, explicit automation deadlines, tentative project concepts marked confirmed, and separately stated facts discarded after injection-like text. The complete original expectations are retained unchanged.

The separate v1 adjudication corrects only the request-text/expected-label disagreements documented in `evaluation/adjudications-v1.json`. Its measured result is 13,021/13,021 assertions and 1,000/1,000 requests. Labels remain agent-reviewed with human review pending; this is not the original frozen score or an independent evaluation. See `evaluation/adjudicated-v1-results.json` for per-case evidence.
