# BriefReady

**Most tools fill in the blanks. BriefReady refuses to.**

Paste a client's project request. Get a draft brief that separates what was stated from what is vague or missing, with every stated point tied to the client's own words.

Team **SoloLeveling** · Gaushik Kumar G · Round 1: The Plan

## How it works

1. Rules catch explicit numbers, dates, currencies and page counts.
2. An LLM (NVIDIA NIM) flags vague wording and returns strict JSON with a quote per point.
3. The **validator** looks for every quote in the pasted text and drops anything it cannot find.
4. The **checklist** turns any of the seven decisions without a valid quote into `Missing` ("To be confirmed").
5. A risk score `100 x sum(w x s) / sum(w)` says whether it is safe to quote.

Seven decisions: Type, Style, Deadline, Scope, Budget, Content and assets, Audience and goal.
Weights: 3 for Deadline, Scope, Budget; 2 for Content and assets, Audience and goal; 1 for Type, Style.
Status score: Confirmed 0, Unclear 0.5, Missing 1. Bands: Low 0-30, Medium 31-60, High 61-100.

## Build steps

Each step is one commit on `main`. A step is ticked only when its tests pass.

- [x] **1. Core engine**: decisions, risk score, quote validator, checklist (`src/lib`, tests in `test/`)
- [ ] 2. Rules extractor for numbers, dates, currencies, page counts
- [ ] 3. Vite + React + Tailwind app shell with the paste box
- [ ] 4. Serverless extraction function (Vercel) with the NVIDIA NIM call and strict JSON
- [ ] 5. Labelled brief and editable checklist
- [ ] 6. Prioritised client questions with one-click copy (all, or P1 only)
- [ ] 7. Two readings: builder vs client
- [ ] 8. Reply loop with change log, undo and audit trail
- [ ] 9. Download as Markdown or text
- [ ] 10. Privacy and security hardening (input cap, rate limit, plain-text output), Vercel deploy

## Run the tests

```bash
npm test
```

Needs Node 20 or newer. No dependencies yet.

## Structure

```
src/lib/decisions.js   the seven decisions, weights, priorities
src/lib/risk.js        risk formula and bands
src/lib/validator.js   quote validator (normalise, stem, 90% fuzzy, split fragments)
src/lib/checklist.js   validate items, fill gaps as Missing, compute risk
test/engine.test.js    slide 6 and slide 10 worked examples, validator edge cases
```

## AI use

Every AI-assisted change is logged in [AI_USE_LOG.md](AI_USE_LOG.md).
