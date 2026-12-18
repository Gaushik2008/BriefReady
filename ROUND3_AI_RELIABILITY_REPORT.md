# NVIDIA NIM reliability

## Findings

The production `/api/extract` probe returned a truncated completion. The endpoint provided only the application-level `truncated` category; the past request's configured model, completion token count, and provider metadata were not available locally. No credentials were inspected. Therefore the precise historical request cause cannot be established from that response alone.

The likely mechanism is a length stop in the bounded output budget. The documented default model is `nvidia/nemotron-3.5-lightning-30b-a3b`, whose reasoning is enabled by default and draws from the same `max_tokens` budget. The API previously used 2,000 output tokens and immediately fell back on `finish_reason: "length"`.

## Changes

- For the exact supported Nemotron 3.5 Lightning model ID, default `chat_template_kwargs.enable_thinking` to `false`; explicit `LLM_EXTRA_BODY.chat_template_kwargs` values still take precedence.
- If the first completion ends with `finish_reason: "length"`, retry once with `max_tokens: 4000` if the shared request deadline has sufficient time. A second truncation or insufficient remaining time returns the existing safe fallback response; partial model text is never parsed as a complete extraction.
- Include the configured model ID in privacy-preserving `nim_extraction` diagnostics. Client text, response bodies, and credentials are not logged.
- Other models retain their configured behavior. Network/status retries, cancellation, rate limits, response-size limits, schema checks and deterministic fallback remain bounded.

## Verification

Mocked provider-contract tests cover first-attempt truncation followed by successful recovery, repeated truncation, model-specific thinking control, bounded token limits, timeout/deadline handling, malformed output and privacy-preserving diagnostics. These tests do not establish live model compatibility or semantic accuracy.

Production should be rechecked with `npm run live-check -- https://brief-ready-xi-teal.vercel.app` after deployment. If the Vercel model is not the documented Nemotron 3.5 Lightning identifier, this model-specific thinking optimization will not apply; the one-time 4,000-token recovery remains available. No successful live inference is claimed until measured after release.
