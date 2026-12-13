
# Verification of the Round 3 workspace

Application f14beed on round3-development. The [draft PR](https://github.com/Gaushik2008/BriefReady/pull/5) remains separate from production.

| Gate | Result |
|---|---|
| npm ci and npm audit --audit-level=high | 234 installed, 235 audited, zero findings |
| npm test | 308 passed across 33 files including migration, restoration and provider simulations. Baseline 253 across 29 |
| npm run lint and npm run build | Passed. JS gzip 79.82 → 96.65 kB. CSS gzip 4.80 → 4.99 kB |
| npm run evaluate:round3 | 66 synthetic cases. 86 → 92 of 96 classifications agreed. All 28 numeric anchors and 54 conflict checks matched |
| E2E_ALL_BROWSERS=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome npm run test:e2e -- --project=chromium --project=firefox | 14 passed. Eight tabs at nine widths from 320 to 1920. See e2e/round3.pw.js for the versioned journey |
| [Application CI](https://github.com/Gaushik2008/BriefReady/actions/runs/49108041512) | 308 automated tests and 21 Playwright scenarios passed across Chromium, Firefox and WebKit |
| Preview | HTTP 302 to Vercel SSO. No production calls |

## Lab observations

Local Vite preview, Chrome headless, Lighthouse mobile landing page. All four scores 100, LCP 1.506 s and CLS 0. Axe reported no violations on the Evidence, Feasibility and Changes tabs at 320 px for a synthetic payments request. Manual assistive technology checks, field INP and live NIM latency remain open.

One Chrome Playwright save click through visible IndexedDB confirmation took 81 ms. Development Node microbenchmarks using the demo averaged 0.19 ms per quick read, 0.006 ms per seven strength assessments and 0.65 ms per scenario over 500 iterations each. Comparison fields averaged 0.31 ms over 100 calls. Parsing a synthetic backup with 50 copies of the last snapshot averaged 14 ms over ten runs. These single-machine samples depend on warmup and load.

The first synthetic evaluation exposed invalid ISO range handling. Engineers reviewed failure cases from both splits. Use fresh independent cases for generalization. Generic website descriptions and budget intervals account for four remaining classification disagreements. See ROUND3_EVALUATION_REPORT.md.
