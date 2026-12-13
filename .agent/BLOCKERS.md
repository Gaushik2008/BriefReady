# Blockers

## External service access

- **Vercel/NVIDIA diagnostics:** no authorized dashboard session or sanitized function log access established. Cannot attribute the historical intermittent provider failures to key/model configuration, provider throttling, network or latency. Minimum external action: authorized operator inspects Vercel function status and NVIDIA dashboard for the exact production deployment, without reading client request bodies or printing credentials.
- **Vercel preview:** previous preview was SSO-gated. Candidate preview status is pending PR push and Vercel checks.
- **Production AI credentials:** not available in this workspace. No candidate live NIM call has been made.
- **WebKit local run:** Chromium and Firefox passed 6/6 each. Playwright WebKit binary is installed, but this Zorin 17/Jammy host lacks Ubuntu 24 fallback runtime libs `libicu74`, `libevent-2.1-7t64`, `libavif16`; WebKit candidate tests are blocked before launch. GitHub CI installs dependencies and remains the supported verification route.
- **Human review/usability:** no independent human labels or freelancer sessions available. Synthetic evaluation is explicitly agent-reviewed.

No blockers permit bypassing authentication, CI protections or release policy.
