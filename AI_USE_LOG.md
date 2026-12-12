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
| 2026-12-09 | Claude (Anthropic) | Reverted prompt v1.1 and v1.2 to v1.0. Those versions added judgement rules the plan does not specify, tuned against expected labels Claude had guessed. v1.0 stays until two reviewers label the five requests | Gaushik Kumar G |
| 2026-12-09 | Claude (Anthropic) | UI/UX redesign at the author's request: annotated request (client words underlined, vague wavy, gaps as blanks), risk meter, example requests, paper/serif/accent styling from the deck, open sections instead of stacked cards. No engine or prompt changes | Gaushik Kumar G |
| 2026-12-11 | Claude (Anthropic) | Stage A: keyword fallback for vague words, project-type intelligence (7 types, grounded topics), evidence labels and inspector, risk factors with methodology, readiness indicator, scenario tests 1-3 | Gaushik Kumar G |
| 2026-12-12 | Claude (Anthropic) | Stage B: reply workflow. Contradiction detection (never silently overwrites a Confirmed value; change markers apply, otherwise the user accepts or keeps), new-scope detector (12-feature keyword lexicon, quotes the reply), still-open list in the trail, scenario 4 and 5 tests, UI for conflicts and scope flags | Gaushik Kumar G |
| 2026-12-12 | Claude (Anthropic) | Scope boundaries (included / excluded by the client / needs agreement), draft acceptance criteria from confirmed quotes, export sections, double-submit guard, DEMO.md with honest limits | Gaushik Kumar G |
| 2026-12-12 | Claude (Anthropic) | Roadmap Phase 1: clause-scoped change markers, fact-based conflicts with measured deltas, never-downgrade, negation and future-aware scope detection, semantic evidence check for AI quotes, contradiction detection inside the original request; 26 new tests | Gaushik Kumar G |
| 2026-12-12 | Claude (Anthropic) | Specificity guard: a model-proposed Confirmed deadline needs a date or duration, a budget needs an amount, a style needs a concrete direction; otherwise Unclear with the reason shown in the evidence inspector. Found by probing the Phase 1 work with the bakery example ("ready soon" had stayed Confirmed). Rule-built items exempt | Gaushik Kumar G |
| 2026-12-12 | Claude (Anthropic) | Roadmap Phase 2: six-dimension readiness assessment (clarity, scope, deadline, budget, content, acceptance) with blockers, conflicts and next actions; client-ready brief (12 sections incl. client approval) built only from quotes; Save as PDF via the browser print dialog (no library, so every currency symbol prints correctly); client brief Markdown download. Replaces the single readiness bar | Gaushik Kumar G |
| 2026-12-12 | Claude (Anthropic) | UI/UX redesign at the author's request: three-step workflow (Understand, Ask the client, Brief) as accessible tabs, always-visible summary strip, request collapses after analysis, landing explainer, next-step buttons, print isolation for the client brief. Same components and engine; layout only | Gaushik Kumar G |
| 2026-12-12 | Claude (Anthropic) | Declutter at the author's request: five tabs (Overview, Questions, Brief essentials; Scope, Details for the rest); Overview shows only the marked-up request and the decision table; duplicate gaps list removed there | Gaushik Kumar G |
| 2026-12-12 | Claude (Anthropic) | Palette change at the author's request: white tones, near-black text, blue accent, red/orange/green only for status. Orange is now its own colour (warn) so Medium and Unclear no longer share the brand colour. White cards on a light page, "Why this score" shows three factors with the next step first and the reason on click | Gaushik Kumar G |
| 2026-12-12 | Claude (Anthropic) | Traffic-light status colours at the author's request: green, yellow, red (orange removed). Vague words in the request use a yellow highlight with a darker yellow wavy underline; yellow badges use dark text for contrast | Gaushik Kumar G |
