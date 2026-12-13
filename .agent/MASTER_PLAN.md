# BriefReady Round 2 stabilization plan

## Mission

Verify and stabilize all existing Round 2 functionality while keeping the three Round 3 commitments in the roadmap. Treat source quotes and uncertainty as product invariants: no quote, no guess. Do not persist client briefs or add accounts or unrelated services.

## Work order

1. Reconcile the release branch with current `origin/main`; preserve both the newer instant/local-first workflow and reviewed evidence/security fixes.
2. Establish a reproducible install, test, lint and build baseline on the integrated tree.
3. Independently audit extraction/AI, classification/risk/readiness/reply logic, and UI/workflows.
4. Fix only reproducible in-scope defects and add regression tests.
5. Run full unit/integration, browser, build, lint, dependency and privacy checks.
6. Verify a fresh Vercel preview and public production demo where access allows.
7. Produce feature matrix, demo guide, verification report, screenshots and final blocker list.
8. Merge/push to `main` and release only after review and required checks pass; run production smoke checks after deployment.

## Acceptance

All seven decisions are classified with quote-backed evidence; risk/readiness are deterministic and bounded; questions, contradictions, scope changes, reply analysis, conflict resolution, undo, editable brief/checklist and exports work; AI failure retains usable local results; no secrets or client requests are persisted; mobile and keyboard workflows remain usable. Every claim in final artifacts must cite actual test/deployment evidence.

## Out of scope

Round 3 commitments, accounts, subscriptions, billing, databases, persistent client-brief storage, broad AI-chat features and unrelated redesigns.
