# Orchid Studio judge walkthrough

The client cuts the budget while expanding the website. Show which promises survive, what becomes more expensive and who must approve the change.

Run `npm ci` followed by `npm run dev` in the development checkout. Use the local address printed by Vite. For a short demonstration, open Projects and import [the example](demo3/project.json) as a copy, then start at step 5. The [generator](scripts/demo3.mjs) rebuilds the example with `node scripts/demo3.mjs`. It overwrites demo3 outputs with fresh IDs and timestamps and uses local analysis.

1. Enter “Build a modern website quickly.” Choose Analyze request. Show the seven decisions and the missing budget. In Projects, name the project Orchid Studio and Save project. Open Changes & reports and inspect the active questions.
2. In Questions, paste “Budget ₹50,000. Launch within six weeks. I need five pages and a contact form.” Choose Update from reply. In Evidence, expand Budget and point to the highlighted amount in reply 1.
3. Set Feasibility to INR and an hourly rate of 900. Enter Demo reviewer under Approved by and Record approval. This simulated internal checkpoint is version 2. Reload, open Projects and Resume.
4. Add “Also add payments and an admin dashboard.” Show the payment provider and roles dependencies. Save version 3. Add “Actually, the budget is ₹40,000. Payments can wait until phase two.” Save version 4.
5. In Changes & reports, choose Change request. Show the revised amount, deferred payments and dashboard expansion relative to approved version 2. Ask who can supply permissions and data. Mark a question Follow-up. Compare with the [generated report](demo3/Change-request.md).
6. In Feasibility, compare Full scope with Minimum release. Assign the dashboard to phase 2 and choose Phase one. Compare [scenario results](demo3/scenarios.json) and [feasibility summary](demo3/Feasibility-summary.md). The scenarios model alternatives without changing the client budget.
7. In Projects, compare versions 2 and 4 against [the saved fields](demo3/comparison.json). Export project before restoring. Restore version 2 and verify a new draft appears with later history intact. Import the exported copy to return to version 4.
8. Under Changes & reports choose Client approval. Inspect scope and assumptions before downloading Markdown or Plain text, or use Print / PDF. Compare [the sample](demo3/Client-approval.md). A named checkpoint records internal review only.

Use the [conversation](demo3/conversation.txt) for copy and paste. The [browser journey](e2e/round3.pw.js) exercises the workflow. This demonstration requires no live model call.
