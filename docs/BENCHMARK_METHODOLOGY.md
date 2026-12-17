# Benchmark methodology

Run `npm run evaluate:frozen` from the repository root. The runner reads the unchanged root `benchmark-1000-cases.json`, verifies 1,000 unique case IDs, evaluates the deterministic offline engine, and writes `evaluation/frozen-1000-results.json`.

It reports 13,025 mandatory assertions, assertion-level accuracy, fully passing request count, request-level accuracy, and failures with case ID, original input, expected and actual results, and failed checks. A request passes only if every applicable assertion passes. Evidence anchors are checked against validated candidates for that category, not only a single summary quote.

This is a synthetic offline benchmark. Labels have not been independently human-reviewed, and no live model/provider calls are made. Do not interpret it as a live AI success rate or independent holdout. The separate Round 2 and Round 3 evaluations use their own fixture sets and report their limitations in their output.
