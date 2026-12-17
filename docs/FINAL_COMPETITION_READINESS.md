# Final competition readiness

The local candidate supports the judge journey in `FINAL_DEMO_SCRIPT.md`, including deterministic fallback. The existing demo and judge Q&A avoid claiming unmeasured live AI success.

Verified locally: lint, production build, 432 unit tests, Round 2, Chromium 51/51, Firefox 51/51, and zero reported dependency vulnerabilities. The frozen benchmark meets the assertion target but misses the request target (966/1,000). Round 3 is 19/20, with an agent-label conflict on budget-range status. The inspected development set is not an independent holdout.

Live AI, a fresh final holdout, candidate GitHub CI, a candidate Vercel deployment, complete production UI workflows, and WebKit remain unverified. Consequently this candidate is not release-qualified under the stated targets. Production push requires an explicit release exception.
