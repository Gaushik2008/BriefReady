# Bug registry

| ID | Priority | Defect | Root cause | Fix | Verification | Status |
|---|---|---|---|---|---|---|
| BUG-001 | P1 | “site look better and faster” could create an unclear delivery deadline | Context-insensitive `fast(er)` matching | Guard performance context unless deadline cue exists | Focused regression + full 253 tests | Fixed |
| BUG-002 | P1 | Explicit revision from fixed budget to flexible remained confirmed | Lower status rank ignored even with change cue | Apply explicit same-clause Confirmed→Unclear change and make undoable | Reply/audit/undo regression + full suite | Fixed |
| BUG-003 | P1 | “Not only payments…” excluded payments | Bare `not` matched before additive “only” | Exempt “not only/just” from negation | Additive/exclusion regression + full suite | Fixed |
| BUG-004 | P1 | Transient NIM failures had no retry; empty all-rejected 200 looked successful | Single attempt and no empty/rejected guard | One bounded retry, error classification, invalid extraction fallback | Mocked API regressions; production smoke confirms fallback preserves analysis | Application issue fixed; provider-side intermittent availability remains undiagnosed (1/5 AI refinement in latest smoke) |
| BUG-005 | P2 | Historical labels could be mistaken for accuracy ground truth | Five expected labels lack independent human adjudication | Preserve historical set; separate explicitly agent-reviewed evaluation | Reproducible 14-case script and output | Addressed/documented |
