# Final release report

This is a verified local development checkpoint, not a production release.

- Branch: `main`.
- Starting commit: `cdef4dc`.
- Remote baseline at inspection: `origin/main` at `2d7b1b7`; local `main` contained verified work ahead of origin.
- Candidate implementation commit: `1f8ea53` (`Adjudicate benchmark label conflicts`), containing the final code, frozen report, and adjudication evidence; this report is tracked in a subsequent documentation-only commit.
- Working tree: clean after that report commit.
- GitHub push/CI: none for this candidate.
- Vercel deployment: not triggered; the deployed remote version was not changed.
- Existing production root health check: HTTP 200; no production analysis/fallback flow test was run.
- Validation: 375 unit tests, lint, production build, Chromium and Firefox E2E 51/51 each, audit zero vulnerabilities; see `FINAL_VERIFICATION.md`.
- WebKit could not launch because host libraries `libicu74`, `libevent-2.1-7t64`, and `libavif16` are absent.
- Original frozen offline benchmark: 99.25% assertion accuracy, 96.6% request-level accuracy. The request-level target remains unmet.
- Separately adjudicated v1: 100% on its corrected 13,021 assertions and 1,000 requests; labels are agent-reviewed and awaiting human review, so this is not an independent holdout or replacement for the original result.
- Round 3: 19/20; one reviewed check remains unsuccessful.
- Live provider evaluation and independent holdout: not run.

Do not claim the 10/10 or production release criteria are met. The synthetic benchmark contains questionable expected scope labels; original cases and measured failures were preserved.
