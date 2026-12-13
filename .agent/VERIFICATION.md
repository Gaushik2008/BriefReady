# Verification ledger

## Candidate branch `feature/final-release-hardening`

| Check | Result |
|---|---|
| `npm ci` | Final clean install: 234 packages / 235 audited, no ESLint deprecation/peer warning |
| `npm test` | 253 passed, 29 files |
| `npm run lint` | Passed with ESLint 10.17.0 |
| `npm run build` | Passed; JS 250.82 kB (79.82 kB gzip), CSS 20.64 kB (4.80 kB gzip) |
| `npm audit --audit-level=high` | 0 vulnerabilities |
| `npm run evaluate:round2` | 14 synthetic agent-reviewed cases; 56/56 categories, 23/23 evidence checks, 8/8 risk bands, 3/3 scope, 1/1 reply/undo, 2/2 unsupported proposals |
| Chromium E2E | 6/6 passed using `/usr/bin/google-chrome` |
| Firefox E2E | 6/6 passed |
| WebKit E2E | Blocked before test launch by host missing `libicu74`, `libevent-2.1-7t64`, `libavif16` |
| `git diff --check` | Passed at checkpoint; rerun before commit |
| GitHub Actions | Candidate workflow not yet pushed |
| Production candidate | Not deployed or verified |

Evaluation labels are agent-reviewed and not human ground truth. Production smoke evidence pertains to older `de9f6a2`, not this branch or `64bf975`.
