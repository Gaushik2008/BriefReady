# Benchmark methodology

Run `npm run evaluate:frozen` from the repository root. The runner reads the unchanged root `benchmark-1000-cases.json`, verifies 1,000 unique case IDs, evaluates the deterministic offline engine, and writes `evaluation/frozen-1000-results.json`.

It reports 13,025 mandatory assertions, assertion-level accuracy, fully passing request count, request-level accuracy, and failures with case ID, original input, expected and actual results, and failed checks. A request passes only if every applicable assertion passes. Evidence anchors are checked against validated candidates for that category, not only a single summary quote.

This is a synthetic offline benchmark. Labels have not been independently human-reviewed, and no live model/provider calls are made. Do not interpret it as a live AI success rate or independent holdout. The separate Round 2 and Round 3 evaluations use their own fixture sets and report their limitations in their output.

`npm run evaluate:frozen:adjudicated` applies only the explicit, rationale-bearing overrides in `evaluation/adjudications-v1.json` and writes `evaluation/adjudicated-v1-results.json`. This is a separately versioned semantic adjudication of identified synthetic label errors, not a replacement for the frozen score, a hidden holdout, or human-reviewed ground truth. It is reported separately and is not used for iterative tuning claims.

Development datasets are named `evaluation/development-210-*`. They were examined to guide fixes and must not be reported as unseen evaluation. The final holdout requirement was not completed on this candidate. The 33 original benchmark expectation corrections are agent-authored and have not received independent human review.
