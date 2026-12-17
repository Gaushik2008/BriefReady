# Root cause analysis

Starting commit: `cdef4dc`. Work was performed on local `main`; no remote commits were introduced during this run.

## Verified defects fixed

- Feature mentions in a scope checklist were treated as mutually conflicting even when they were additive. Scope now preserves additive requirements and flags distinct explicit page counts as a conflict.
- Scope negation depended on later positive-action words, so “do not build a dashboard” could be reactivated by a later verb. Clause splitting now separates additive clauses and negation remains local; “not without” is treated as positive.
- Conditional and future scope mentions leaked into current deliverables. These are excluded from current confirmed scope while phase-two scope remains visibly unclear.
- Deadline parsing did not recognize day-first dotted dates. Dates such as `25.11.2027` are now recognized.
- Explicitly unresolved scope phrases and audience descriptions such as “busy parents” lacked deterministic coverage.
- Written GBP and Indian currency amount variants needed normalization support; currency and amount recognition now covers those expressions.

## Frozen benchmark limitations

The 1,000-case file is synthetic and has no independent human adjudication. It contains expectation conflicts: e.g. explicit API work to sync inventory, process refunds, or track orders is labelled as missing scope, and conditional/deferred mentions are inconsistently labelled. These disagreements are preserved in the frozen input and results; no expected labels were changed. See `evaluation/frozen-1000-results.json` for individual failures.

The benchmark's request-level pass rate remains below the stated 99% goal. Its result must not be presented as semantic ground truth.
