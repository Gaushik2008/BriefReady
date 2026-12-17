# Benchmark results

Measured against the frozen synthetic 1,000-request set using the deterministic engine:

| Metric | `33991a8` | Selected candidate (`02c8e59` plus fixes) |
|---|---:|---:|
| Assertions passed | 12,927 / 13,025 | 12,907 / 13,025 |
| Assertion accuracy | 99.25% | 99.09% |
| Fully passing requests | 966 / 1,000 | 948 / 1,000 |
| Request accuracy | 96.6% | 94.8% |
| Failed requests | 34 | 52 |

The current evaluator breakdown is 27 scope, 33 risk score, 13 risk band, 11 deadline status, 24 project type, 4 type status, 5 type evidence-anchor, and 1 budget status assertion mismatches. A request with any failed assertion counts as failed.

The largest candidate regression against old labels comes from the new automation project class, which changes 20 expected generic `app` labels. It is retained because automation is an explicitly supported project category. The dataset is unchanged; no expected values were edited to affect this score.

The separately adjudicated v3 run reports 13,011 / 13,011 assertions and 1,000 / 1,000 requests. Its label changes are agent-reviewed, not independently human-validated, and this score does not replace the frozen result. See the original and versioned adjudication records in `evaluation/`.

The 210-request cycle-5 development set reports 598 / 598 classification checks after iteration. It is tuned and is not an independent holdout. No fresh holdout or live NVIDIA evaluation was completed. The original frozen benchmark target of 99% request accuracy is waived under the deadline release authorization; 94.8% is the measured result, not a claim of generalization.
