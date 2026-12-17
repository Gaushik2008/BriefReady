# Root cause analysis

Starting commit: `cdef4dc`. Work was performed on local `main`; no remote commits were introduced during this run.

## Verified defects fixed

- Feature mentions in a scope checklist were treated as mutually conflicting even when they were additive. Scope now preserves additive requirements and flags distinct explicit page counts as a conflict.
- Scope negation depended on later positive-action words, so “do not build a dashboard” could be reactivated by a later verb. Clause splitting now separates additive clauses and negation remains local; “not without” is treated as positive.
- Conditional and future scope mentions leaked into current deliverables. These are excluded from current confirmed scope while phase-two scope remains visibly unclear.
- Deadline parsing did not recognize day-first dotted dates. Dates such as `25.11.2027` are now recognized.
- Explicitly unresolved scope phrases and audience descriptions such as “busy parents” lacked deterministic coverage.
- Written GBP and Indian currency amount variants needed normalization support; currency and amount recognition now covers those expressions.
- The third development pass found missing explicit project aliases (e.g. shopping sites, document-grounded assistants, and browser-based systems), integration phrasing with longer connector names, tentative project wording, prompt-injection type claims, and common relative deadlines such as “by noon.” Deterministic aliases and regression cases were added without changing provider behavior.

## Frozen benchmark limitations

The 1,000-case file is synthetic and has no independent human adjudication. It contains expectation conflicts: e.g. explicit API work to sync inventory, process refunds, or track orders is labelled as missing scope, and conditional/deferred mentions are inconsistently labelled. These disagreements are preserved in the frozen input and results; no expected labels were changed. See `evaluation/frozen-1000-results.json` for individual failures.

The benchmark's request-level pass rate remains below the stated 99% goal. Its result must not be presented as semantic ground truth.

## Remaining gaps

The 210-case third development set reached 619/644 assertions (96.12%) and 196/210 complete requests (93.33%). It remains below target, and its failures include uncertain taxonomy boundaries between a generic application and SaaS, plus semantics for tentative mentions and a revised 2D/3D game. Because those cases were inspected, this set is not a fresh holdout. No additional application changes were made from its post-fix run. A new final holdout remains unmeasured.
