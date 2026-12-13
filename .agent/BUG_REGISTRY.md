# Bug registry

| ID | Severity | Finding | State | Evidence / regression test | Fix commit |
|---|---|---|---|---|---|
| BR-B001 | P1 | Conditional rules and duplicate rule offsets could produce unsupported or mismatched evidence | Fixed | `tests/evidence.test.js` | `e404d30` |
| BR-B002 | P1 | Explicitly withdrawn requirements were not downgraded | Fixed | `tests/replyLoop.test.jsx` | `e404d30` |
| BR-B003 | P1 | Equivalent facts could be presented as contradictions | Fixed | `tests/evidence.test.js` | `e404d30` |
| BR-B004 | P1 | Late conflict replies could resolve out of chronological order | Fixed | `tests/replyLoop.test.jsx` | `e404d30` |
| BR-B005 | P1 | Edited brief/checklist state could be lost across reply refresh and undo | Fixed | `tests/brief.test.jsx`, browser workflow | `e404d30` |
| BR-B006 | P1 | Timeout fallback could replace an edited workspace without confirmation | Fixed | `e2e/workspace.pw.js` | `e404d30` |
| BR-B007 | P2 | Retry-After could precede the active quota-window reset | Fixed | `tests/extract.test.js` | `e404d30` |
| BR-B008 | P2 | Mobile Confirmed status wrapped awkwardly | Fixed | Mobile screenshot review, axe | `62aa108` |
| BR-B009 | P1 | Exact but category-neutral AI quote could confirm an unsupported decision | Fixed | `tests/roadmapPhase1.test.js`; neutral style/audience quote regression | Round 2 integration |
| BR-B010 | P1 | Topic classifier marked an explicitly excluded feature as included | Fixed | `tests/round2Regression.test.js`; no-shipping store case | Round 2 integration |
| BR-B011 | P2 | Sentence-level uncertainty hid a definite adjacent feature addition | Fixed | `tests/round2Regression.test.js`; future blog plus current payments | Round 2 integration |
| BR-B012 | P2 | A budget range was classified as competing amounts | Fixed | `tests/round2Regression.test.js`; between-range vs or-alternative | Round 2 integration |

Earlier baseline observed production matching only 2/5 historical fixtures; those fixture differences require human classification and are not automatically labeled defects.

The independent readiness audit's proposed conflict-action issue was not reproduced: each readiness dimension sets its conflict-specific `action`, and `nextActions` returns that same property. It is not registered as a defect.

New confirmed issues are appended with a reproducible case and resolution status. Do not record secrets or real client requests.
