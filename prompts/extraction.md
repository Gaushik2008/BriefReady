# Extraction prompt

Version: 1.3
Date: 2026-12-12
Source of truth: `SYSTEM_PROMPT` in `src/engine/extraction.js` (keep this file's version and date in step with it).

Contract: the model returns strict JSON `{"items":[{"decision","status","quote"}]}`.
- `status` is only `confirmed` or `unclear`; Missing is never output, the checklist adds it.
- `quote` must be copied verbatim; the validator drops any item whose quote is not in the request.
- User input is encoded as a JSON object with a request field. The text supplies data for extraction.

## Changelog
- 1.0 (2026-12-09): first real prompt.
- 1.3 (2026-12-12): JSON-encoded input and instructions for disputed wording. Pending validation with the configured NVIDIA model and human reviewers.
