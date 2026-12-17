# Excellence progress — final round

Updated: 2026-12-17 · Branch: `round3-development` · Main untouched

## Completed corrections

- **Automatic AI analysis:** `Analyze request` starts AI inference at once. No Refine step. Stale responses are ignored by run token and AbortController.
- **Waiting / Analysing state:** new `WaitingAnalysis` panel shows all seven decisions as `Waiting` while analysis runs. No `Missing` labels, no risk score, no readiness percentage and no questions appear before analysis completes.
- **Fallback clarity:** when AI fails, the local rules-based result appears with the message "AI read was not available, so this is the locally analysed read of the exact words."
- **Cancellation and error recovery:** a running analysis can be cancelled and the request stays in the box. A failed replacement restores the previous analysis.
- **Contextual project type — Game:** added a `Game` project type with grounded topics for dimensionality, genre, target platforms, gameplay mechanics, multiplayer, art style and reference product.
- **3D game correction:** "Build a 3D game." gives game type (`3D game`), confirmed dimensionality `3D`, no art-style assumption, no 2D/3D question, and asks about genre, platform and mechanics. "2D platformer", "multiplayer 3D racing game", "pixel-art horror game", "realistic-looking mobile game" and "game like Minecraft" are handled without inventing engine, genre or features.
- **Project-specific risk review:** Details lists open P1 project-specific gaps with reasons. They do not change the weighted risk score.
- **Responsive fix:** approval signature lines no longer overflow at 320px.
- **CI CSP fix:** `style-src` now allows inline styles needed by React inline style attributes (WebKit failed on this). The e2e test no longer filters CSP console errors.
- **Lint fix:** the evaluation helper scripts were cleaned (unused imports/variables, hard-coded paths).
- **Docs:** README and AI reliability report now describe automatic analysis instead of the removed Refine workflow. Added `.agent/REAL_USER_TESTING_PACKAGE.md`.

## Verification (2026-12-17, local)

- Lint: pass.
- Unit tests: 363 passed (37 files).
- Build: pass. JS 72.65 kB gzip, CSS 5.35 kB gzip.
- Round 3 evaluation: agreement dev 75/76, held-out 19/20; confirmed precision 23/23 and 10/10; unsupported confirmations 0/23 and 0/10; numeric anchor 28/28; missing recall 39/39 and 7/7; risk band 6/6. Remaining agreement gaps: R3-015 and R3-016 (budget ranges labelled confirmed in the synthetic set, while the engine marks ranges Unclear by design; an existing regression test expects Unclear for a budget range).
- Playwright Chromium: 51/51 passed.
- Playwright Firefox (workspace suite changed by this work): 8/8 passed.
- WebKit locally: blocked by missing system libraries (`libicu74`, `libevent-2.1-7t64`, `libavif16`); CI is the verification path.
- `npm audit --audit-level=high`: 0 vulnerabilities.
- `git diff --check`: clean.

## Outstanding / externally blocked

- **Live NVIDIA inference:** no `NVIDIA_API_KEY` or `LLM_MODEL` in this environment and no `.env`. Live model identity, latency and success rate are unverified. `.env.example` names `nvidia/nemotron-3.5-lightning-30b-a3b`; production must confirm it actually works.
- **Real-user validation:** not run. Testing package is prepared in `.agent/REAL_USER_TESTING_PACKAGE.md`.
- **WebKit local run:** needs system packages; verified through GitHub Actions instead.
- **Production deployment:** waits for explicit authorization after CI passes on the final commit.

## Next

Inspect the latest GitHub Actions run for the pushed commit (including WebKit), fix any remaining failure, then request production merge authorization.
