# NVIDIA NIM reliability

## Findings

The production `/api/extract` probe returned a truncated completion. The endpoint provided only the application-level `truncated` category; the past request's configured model, completion token count, and provider metadata were not available locally. No credentials were inspected. Therefore the precise historical request cause cannot be established from that response alone.

The likely mechanism is a length stop in the bounded output budget. The documented default model is `nvidia/nemotron-3.5-lightning-30b-a3b`; the repository's model-selection log also records `nvidia/nemotron-3-ultra-550b-a55b`. NVIDIA documents reasoning as enabled by default for these models and drawn from the same `max_tokens` budget. The API previously used 2,000 output tokens and immediately fell back on `finish_reason: "length"`. The actual Vercel model setting was not inspected, so the precise cause remains unconfirmed.

## Changes

- For the exact documented Nemotron 3.5 Lightning and Nemotron 3 Ultra IDs, default `chat_template_kwargs.enable_thinking` to `false`; explicit `LLM_EXTRA_BODY.chat_template_kwargs` values still take precedence.
- If the first completion ends with `finish_reason: "length"`, retry once with `max_tokens: 4000` if the shared request deadline has sufficient time. A second truncation or insufficient remaining time returns the existing safe fallback response; partial model text is never parsed as a complete extraction.
- Include the configured model ID in privacy-preserving `nim_extraction` diagnostics. Client text, response bodies, and credentials are not logged.
- Other models retain their configured behavior. Network/status retries, cancellation, rate limits, response-size limits, schema checks and deterministic fallback remain bounded.

## Verification

Mocked provider-contract tests cover first-attempt truncation followed by successful recovery, repeated truncation, model-specific thinking control for both supported IDs, bounded token limits, timeout/deadline handling, malformed output and privacy-preserving diagnostics. These tests do not establish live model compatibility or semantic accuracy.

Two sequential five-request production fixture checks were run. Before the Ultra-specific setting, one request used deterministic fallback and four returned AI-backed results; one of five matched the fixture's statuses and risk. After the Ultra-specific setting, all five returned AI-backed results without fallback/truncation, and two of five matched the fixture's statuses and risk. Three still differed. This small repeated fixture sample is not independent, does not establish a representative semantic-accuracy rate, and does not confirm the configured model ID because deployment environment values were not inspected.
