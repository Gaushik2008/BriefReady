# NVIDIA NIM reliability

The [Round 2 verification record](ROUND2_VERIFICATION_REPORT.md) describes one refinement and four local fallbacks in five production requests. That small sample gives no diagnosis of the provider. No live Round 3 provider measurement was made for this report.

## Request boundary

[App](src/App.jsx) starts AI analysis automatically on Analyze request, with a Waiting state until it finishes, and handles reply updates locally. It sends request text to [the extraction endpoint](api/extract.js). NVIDIA_API_KEY and LLM_MODEL belong in the server environment. Keep client material out of test cases. The UI checks in-flight state, cancellation and a run token before applying a result. If AI fails, a clearly labelled local analysis is shown.

The handler shares one abort signal across at most two attempts. LLM_TIMEOUT_MS defaults to 20,000 and caps at 25,000. Retryable statuses are 408, 429, 500, 502, 503 and 504. A transport failure can also be retried. Retry-After accepts seconds or an HTTP date. Otherwise the first retry waits 100–199 ms. The remaining budget must exceed the wait plus 500 ms. A rejected attempt's response body is cancelled before retry. Authentication rejection does not trigger a retry.

## Diagnose a fallback

| Outcome | Interpretation and next check |
|---|---|
| not_configured | Verify both server settings in the intended deployment environment. |
| provider_rejected | Check upstream status and model access. |
| provider_unavailable or network_failure | Distinguish an upstream response from an unreachable provider. Check attempts and elapsed time. |
| timeout | Compare the shared budget with function duration. |
| truncated | The model reported a length stop. Even parseable partial output is discarded. Review LLM_MAX_TOKENS, default 2,000 and maximum 4,000. |
| invalid_response or invalid_extraction | Check parsing and evidence rejection separately using synthetic fixtures. |
| success_with_rejected_items | Inspect accepted spans and rejected counts. A successful HTTP request cannot establish semantic correctness. |

Use request ID, outcome, attempts, upstream status and elapsed time from nim_extraction events where available. The handler clears prior attempt status so a later transport failure cannot inherit an earlier HTTP code. The in-memory limiter applies per instance. Dashboard access and matching metadata would be needed to attribute past failures.

Run `npx vitest run tests/extract.test.js tests/analyse.test.js` for local contracts. Mocked transport cannot establish live model compatibility, latency or availability.
