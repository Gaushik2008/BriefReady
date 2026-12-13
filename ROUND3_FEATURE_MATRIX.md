# Round 3 commitment traceability

Each row identifies an observable check. Test links identify coverage. Browser execution and deployment require separate run evidence.

| Commitment and capability | Implementation | Observable check and evidence | Boundary |
|---|---|---|---|
| 1 · Local analysis and NIM refinement | [analyse](src/engine/analyse.js), [API](api/extract.js) | Failure retains the quick read. [Transport](tests/extract.test.js) and [analysis](tests/analyse.test.js) | Synthetic transport cannot measure provider uptime. |
| 1 · Context, numbers and reconciliation | [verification](src/engine/verification.js), [labeller](src/engine/labeller.js) | Reject altered figures and unsupported proposals. Preserve supported local evidence. [Regression cases](tests/evidence3.test.js) | Rules can miss context. |
| 1 · Evidence strength and source history | [inspector](src/Review.jsx) | Expand Budget to see reply, highlight and revision. [Journey](e2e/round3.pw.js) | Server rejections may have counts only. |
| 1 · Comparable evaluation | [runner](scripts/eval3.mjs), [cases](evaluation/round3-cases.json) | Compare baseline and working tree on 66 cases in the [report](ROUND3_EVALUATION_REPORT.md). | Agent-reviewed labels. |
| 2 · Graph, scope and blockers | [planner](src/plan.js) | Inspect payment prerequisites, remove linked features and detect circular links. [Planning tests](tests/plan.test.js) | Inferred prerequisites require review. |
| 2 · Complexity, effort, budget, timeline and readiness | [dashboard](src/Plan.jsx), [formula](ROUND3_FEASIBILITY_ENGINE.md) | Change rates and capacity, check overhead, ranges and shortfalls. [Planning tests](tests/plan.test.js) | No market calibration or currency conversion. |
| 2 · Scenario isolation | [comparison](src/Plan.jsx) | Compare full scope with essentials or phase one. [Sample ranges](demo3/scenarios.json), [journey](e2e/round3.pw.js) | Shared rates and capacity. |
| 3 · Local library, import and migration | [library](src/Projects.jsx), [storage](src/projects.js) | Save, resume, duplicate, rename, archive, delete or import a copy. [Parser tests](tests/projects.test.js), [reload check](e2e/round3.pw.js) | Browser-local. Manually check library administration controls. |
| 3 · History, approval and restore | [snapshots](src/projects.js) | Compare saved fields, export a prefix and append a restoration. [Version tests](tests/projects.test.js), [sample](demo3/comparison.json) | Manual saves. No signer authentication. |
| 3 · Adaptive clarification | [question logic](src/changes.js) | Retain answered dependencies across unrelated replies and surface conflicting amounts. [Tests](tests/changes.test.js) | Context keys can change when wording changes. |
| 3 · Impact and change requests | [change review](src/changes.js) | Compare approval with current scope, dependencies, estimates, risk and readiness. [Example](demo3/Change-request.md), [tests](tests/changes.test.js) | Both sides use current assumptions. |
| 3 · Versioned documents | [reports](src/Changes.jsx), [generator](scripts/demo3.mjs) | Select project brief, scope baseline, change request, feasibility, quotation readiness, clarification or client approval. [Download checks](e2e/round3.pw.js) | Browser print settings control PDF output. |

## Reproduce the focused checks

Run `npx vitest run tests/projects.test.js tests/changes.test.js tests/extract.test.js tests/analyse.test.js tests/validator.test.js tests/plan.test.js tests/evidence3.test.js` from the repository root. For the separate browser workflow, see the [judge guide](ROUND3_DEMO_GUIDE.md). Review [limitations](ROUND3_LIMITATIONS.md) before interpreting results.
