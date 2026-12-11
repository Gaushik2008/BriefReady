# Extraction prompt

Version: 1.2
Date: 2026-12-09
Source of truth: `SYSTEM_PROMPT` in `src/engine/extraction.js` (keep this file's version and date in step with it).

Contract: the model returns strict JSON `{"items":[{"decision","status","quote"}]}`.
- `status` is only `confirmed` or `unclear`; Missing is never output, the checklist adds it.
- `quote` must be copied verbatim; the validator drops any item whose quote is not in the request.
- The request is wrapped in `<request>` tags and treated as data, never as instructions.

## Changelog
- 1.0 (2026-12-09): first real prompt.
- 1.1 (2026-12-09): added judgement rules for type, scope, content, audience and vague comparatives, after live-check showed the model more conservative than the plan's expected labels on requests 1, 4 and 5. **Unvalidated:** the rules were written to resolve those disagreements and have not yet been checked against two independent human reviewers (README section 17).
- 1.2 (2026-12-09): v1.1 over-fired on scope ("website", "Add AI to our app" became scope Unclear), dropped Type for "my site", and lost Style for a brand-guide reference (live-check regressed requests 2, 3 and 5). Narrowed the scope rule to named commercial systems, listed concrete types, added a style rule and allowed one phrase to support two decisions. **Unvalidated:** tuned against the same five requests; do not treat matching them as evidence of accuracy.
