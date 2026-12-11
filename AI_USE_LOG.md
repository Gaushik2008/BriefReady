# AI Use Log

Every AI-assisted change is logged with the date, tool, a summary of the prompt, and who reviewed it.

| Date | Tool | Prompt summary | Reviewed by |
|---|---|---|---|
| 2026-12-09 | Claude (Anthropic) | Drafted README and scaffolded the project (Phase 0) from the Round 1 plan | Gaushik Kumar G |
| 2026-12-09 | Claude (Anthropic) | Phase 1 step 1: checklist module (seven decisions, weights, priorities) and tests | Gaushik Kumar G |
| 2026-12-09 | Claude (Anthropic) | Phase 1 step 2: rules module (amounts, dates, durations, page counts) and tests | Gaushik Kumar G |
| 2026-12-09 | Claude (Anthropic) | Phase 1 step 3: extraction prompt v1.0, strict-JSON parser, api/extract.js (key server-side, input cap, rate limit) and tests | Gaushik Kumar G |
| 2026-12-09 | Claude (Anthropic) | Phase 1 step 4: quote validator (normalise, stem, 90% fuzzy, two fragments, dropped count) and tests | Gaushik Kumar G |
| 2026-12-09 | Claude (Anthropic) | Phase 1 step 5: labeller (merge rules + LLM, validate, label, fill Missing) and risk score; questionOrder now includes Type; tests on the five fixtures | Gaushik Kumar G |
| 2026-12-09 | Claude (Anthropic) | Phase 2 step 1: paste-input screen with data warning, analyse pipeline with rules-only fallback, summary result; tests | Gaushik Kumar G |
| 2026-12-09 | Claude (Anthropic) | Phase 2 step 2: decision table (status badges, client quotes, approximate-match marker, dropped count) and tests | Gaushik Kumar G |
| 2026-12-10 | Claude (Anthropic) | Phase 2 step 3: editable brief and checklist (confirmed only), manual lines, restore client words; tests | Gaushik Kumar G |
| 2026-12-10 | Claude (Anthropic) | Phase 2 steps 4-5: prioritised client questions with copy all / P1 only; tests | Gaushik Kumar G |
| 2026-12-10 | Claude (Anthropic) | Phase 3 step 2: two readings (builder vs client) from a fixed table, shown only for unclear or missing decisions; tests | Gaushik Kumar G |
| 2026-12-10 | Claude (Anthropic) | Phase 3 steps 3-4: reply loop, audit trail, per-change undo and redo, brief merge; tests | Gaushik Kumar G |
| 2026-12-10 | Claude (Anthropic) | Phase 3 step 5: download brief as Markdown or text with audit trail; tests | Gaushik Kumar G |
| 2026-12-10 | Claude (Anthropic) | Phase 4 step 3: validator stress test (genuine quotes vs invented and near-miss quotes); fixed one-digit fuzzy leak so digit-bearing quotes match exactly | Gaushik Kumar G |
| 2026-12-11 | Claude (Anthropic) | Phase 4 step 6: accessibility and error states (skip link, focus to results, visible focus, reduced motion, reply error beside its box, named tick and undo controls); tests | Gaushik Kumar G |
| 2026-12-09 | Claude (Anthropic) | Live-check script for the five fixtures; parser now ignores <think> blocks and prose around JSON; max_tokens 2000 for the reasoning model. Provider NVIDIA NIM, model nvidia/nemotron-3-ultra-550b-a55b (chosen by author) | Gaushik Kumar G |
| 2026-12-09 | Claude (Anthropic) | Extraction prompt v1.1: judgement rules for type, scope, content, audience, vague comparatives. Unvalidated until two reviewers label the five requests | Gaushik Kumar G |
| 2026-12-09 | Claude (Anthropic) | Extraction prompt v1.2: narrowed scope rule, concrete type list, style rule, one phrase may support two decisions, after live-check regressions on v1.1. Unvalidated | Gaushik Kumar G |
