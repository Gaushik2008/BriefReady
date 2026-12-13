# Round 3 limitations

| Decision | Evidence still needed | Practical safeguard |
|---|---|---|
| Can we rely on extraction? | [Evaluation](ROUND3_EVALUATION_REPORT.md) uses synthetic agent-reviewed labels. The held-out cases are now public. Literal matches can still have the wrong meaning. | Review each quotation in context, especially ranges, negations and multi-clause revisions. Use fresh independently labelled cases before generalizing. |
| Will refinement be available? | [Provider history](ROUND3_AI_RELIABILITY_REPORT.md) contains fallbacks. Local contract tests cannot establish live availability. | Demonstrate local analysis first. Use synthetic inputs for an authorized preview check. |
| Can we issue a fixed quote? | [Planning](ROUND3_FEASIBILITY_ENGINE.md) uses a finite feature catalogue, adjustable assumptions and uncalibrated thresholds. | Review missing work, prerequisites, team availability and currency with a freelancer. Fit only describes the selected assumptions. |
| Can a project move between devices? | IndexedDB belongs to a browser profile and origin. There is no automatic cloud synchronization. Full snapshots increase backup size. | Save explicitly, export private copies and check import before clearing site data. The parser limits backups to 10 MiB. |
| Does approval establish identity? | Approval names are entered manually. Imported history is editable outside the app. | Obtain external client sign-off where required. Inspect working notes before sharing documents. |
| Can we claim usability or accessibility certification? | Scripted browser journeys do not substitute for freelancer research or assistive technology testing. | Run observed tasks with real reviewers and document problems before making such claims. |

A development branch build does not establish preview access or production readiness. Keep Round 2 production separate from Round 3 tests.
