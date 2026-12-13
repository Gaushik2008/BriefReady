# Engineering decisions

- Keep the original five historical fixture expected labels unchanged; add a separate synthetic agent-reviewed set and call it neither human ground truth nor model accuracy.
- Retry NIM at most once for selected 408/429/5xx responses and fetch `TypeError`; respect valid `Retry-After` only while total request budget allows. Do not retry auth, invalid requests/responses, or timeout aborts.
- Return a generic provider status/code and request correlation ID. Log only request ID, outcome, count, upstream status and elapsed milliseconds; never log client text, prompts, credentials, provider body or raw IP.
- Preserve no-account/no-database/local-first behavior; client replies stay in browser. Avoid new paid services and dependencies.
- Preserve all three Round 3 commitments as future work. Stabilize existing Round 2 only.
- Treat production status on `64bf975` and smoke on `de9f6a2` as separate historical evidence. Current application release `dabe13c` has its own Vercel success status, HTTP 200 and five-request smoke record.
- Use authentic browser-generated screenshot assets and keep the 15-slide deck text editable where already available; screenshots remain image objects.
- Replace the unsupported ESLint 9 / `eslint-plugin-react` pairing with ESLint 10.17 after confirming the repository uses only `react/jsx-uses-vars`; fresh install, native JSX-aware lint, tests and audit all pass without adding a replacement plugin.
