# Blockers

## External service access

- **Vercel/NVIDIA diagnostics:** no authorized dashboard session or sanitized function log access established. The latest production smoke on `dabe13c` had one AI refinement and four fallbacks. Cannot attribute failures to key/model configuration, throttling, provider errors or latency. Minimum external action: inspect sanitized Vercel function/provider status without reading request bodies or printing credentials.
- **Vercel preview:** deployment is Ready but the preview redirects to SSO; production deployment was separately verified.
- **Production AI:** a bounded five-request smoke was performed with repository fixtures; intermittent AI availability persists while local fallback remains usable.
- **WebKit local run:** this Zorin 17/Jammy host lacks Ubuntu 24 fallback runtime libs `libicu74`, `libevent-2.1-7t64`, `libavif16`. Local launch is blocked; GitHub Actions installed dependencies and passed WebKit as part of 18/18 browser tests.
- **Human review/usability:** no independent human labels or freelancer sessions available. Synthetic evaluation is explicitly agent-reviewed.

No blockers permit bypassing authentication, CI protections or release policy.
