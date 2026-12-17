# Round 3 architecture

BriefReady keeps client statements, builder estimates and approvals separate. A lower simulated budget can change a recommendation without changing the quotation shown in Evidence.

## Follow one request

1. [App](src/App.jsx) calls analyseFast in [analyse.js](src/engine/analyse.js). Rules and keywords supply local candidates. Optional refinement sends text through [the Vercel handler](api/extract.js) to NVIDIA NIM. See [failure handling](ROUND3_AI_RELIABILITY_REPORT.md).
2. [Validator](src/engine/validator.js) checks source spans. [Context verification](src/engine/verification.js) independently checks category cues, dates, ranges and conditional language. [Labeller](src/engine/labeller.js) reconciles candidates into the seven decisions. A paraphrase alone cannot establish a confirmed fact.
3. [Reply loop](src/engine/replyLoop.js) retains original rows, replies, changes and conflicts. currentRows projects the working decisions. [Evidence](src/Review.jsx) locates the quotation in the relevant message and displays context. Strong means specific supporting text, Partial indicates a downgrade, Weak indicates uncertainty or withdrawal, Conflicting signals competing evidence and Unsupported means support is absent. These labels have no calibrated probabilities.
4. [Planning](src/plan.js) derives work, dependencies and feasibility from messages, rows and separate assumptions. [Change review](src/changes.js) compares the proposal with the most recent approval under identical assumptions. It supplies questions and document sections to [Changes & reports](src/Changes.jsx).
5. [Projects](src/Projects.jsx) saves explicit snapshots through [projects.js](src/projects.js). Reopening a version restores its inputs. Calculations can change when the engine changes.

## Maintenance

Keep new evidence checks independent of provider wording. Add a positive case and a counterexample, then compare the development and held-out splits using [the evaluation protocol](ROUND3_EVALUATION_REPORT.md). Check that changes to saved state remain importable using the [lifecycle contract](ROUND3_REQUIREMENT_LIFECYCLE.md). Use the [traceability matrix](ROUND3_FEATURE_MATRIX.md) to select regression tests.
