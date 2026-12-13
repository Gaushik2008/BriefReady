# Verification ledger

## Release

- **Source commit:** `75eaedd67adae5f422e2f478a9fa763399a6e206`
- **PR:** [#2](https://github.com/Gaushik2008/BriefReady/pull/2), merged.
- **Main release commit:** `dabe13c399698a3b5946d6666ed6cb7288b388fb`
- **GitHub Actions:** PR and main runs passed all checks, including 18/18 Playwright scenarios across Chromium, Firefox and WebKit.
- **Vercel:** GitHub status reports deployment completed for `dabe13c`.
- **Production:** public alias returned HTTP 200; five synthetic request smoke completed.

## Local quality gates

| Check | Result |
|---|---|
| `npm ci` | 234 packages installed / 235 audited; no ESLint deprecation or peer warning |
| `npm test` | 253 passed across 29 files |
| `npm run lint` | Passed with ESLint 10.17.0 |
| `npm run build` | Passed; JS 250.82 kB (79.82 kB gzip), CSS 20.64 kB (4.80 kB gzip) |
| `npm audit --audit-level=high` | 0 vulnerabilities |
| `npm run evaluate:round2` | 14 agent-reviewed synthetic cases; 56/56 category comparisons, 23/23 evidence checks, 8/8 risk bands, 3/3 scope cases, 1/1 reply/undo, 2/2 unsupported proposals |
| Local Chromium E2E | 6/6 passed |
| Local Firefox E2E | 6/6 passed |
| GitHub CI E2E | 18/18 passed across Chromium, Firefox and WebKit |
| Local WebKit | Blocked before launch by missing host libraries `libicu74`, `libevent-2.1-7t64`, `libavif16`; CI run passed |
| `git diff --check` | Passed before release commit |

## Production smoke on `dabe13c`

- Five requests from the repository’s synthetic fixture set; no user client material.
- AI refined 1/5; rules-only fallback handled 4/5.
- Exact historical status/risk agreement: 2/5. The one refined output matched; three fallback outputs differed; one fallback matched.
- Expected labels are historical and not independently human-reviewed. These numbers are an availability/reference comparison, not model accuracy.

The 14-case evaluation labels are also agent-reviewed, not human ground truth; it makes no live provider calls. Vercel preview is SSO-gated. Authorized Vercel/NVIDIA diagnostics, human-reviewed labels and freelancer studies remain unavailable. See `.agent/BLOCKERS.md` and `ROUND2_VERIFICATION_REPORT.md`.
