# Round 2 judge demo guide

Use the public app at <https://brief-ready-xi-teal.vercel.app/> if it loads for the judge. The verified local workflow is reproducible with `npm ci`, `npm run build`, then `npm run preview -- --host 127.0.0.1`.

## 3-minute walkthrough

1. Paste: `Build a modern website for my bakery. Finish it soon.` Click **Analyze request**. Explain that the first read runs in the browser, immediately, without sending text anywhere.
2. Review all seven decisions. Point out exact quotes underlined in the request, uncertainty, and missing fields. Show that a quote from one category cannot confirm an unrelated category.
3. Open **Questions** and copy the highest-priority questions. The questions should ask for scope, deadline and budget instead of inventing answers.
4. Paste the client reply: `We need it within six weeks. Budget is £1,500. Also add payment processing and an admin dashboard. Maybe add a blog later.` Show confirmed updates, current scope growth, the future blog marker, the updated score and audit history. Then reply: `Payments can wait until phase two.` Show payments move to the later-phase section and leave current scope and included deliverables.
5. Open the brief, edit a confirmed line and mark it checked. Return to the reply trail, undo a change, then redo it. Show that the user’s edit and checklist state are retained.
6. Download the brief as Markdown and plain text. `Save as PDF` opens the browser print dialog.
7. Optionally click **Refine with AI** before adding a reply. Explain that this sends the pasted request to the configured NVIDIA NIM service. If unavailable, the instant read remains visible.

## Three-reply judge scenario

Start with `Build a modern website quickly.` Then enter these replies in sequence:

1. `Budget ₹50,000. Launch within six weeks. I need five pages and a contact form.`
2. `Also add payments and an admin dashboard.`
3. `Actually, the budget is ₹40,000. Payments can wait until phase two.`

Verify the seven decisions after the first request; evidence-backed deadline, scope and budget after reply 1; new scope after reply 2; and the explicitly revised budget plus payments moved to later phase after reply 3. Undo the budget change, inspect the client brief, download Markdown and text, then reset. The recorded E2E scenario covers this flow in Chromium. The live AI refinement is optional and is not required to demonstrate the deterministic reply workflow.

## Conflict demonstration

Start with `Build a portfolio website. Finish within two weeks.` Submit `We can finish in six weeks. Maybe add a blog later, but add payment integration now.` The audit should show a pending deadline conflict, payment processing as new scope, and the blog as a future idea. Choose **Use the new value** or keep the original; the tool does not choose silently.

## Honest notes

- The latest production smoke used five repository synthetic fixtures on merged `dabe13c`: one received AI refinement and four used rules-only fallback. Exact historical label/risk agreement was 2/5. The historical targets are not human-reviewed truth, and this result is a small availability snapshot, not a model-accuracy estimate.
- The reference targets are not independently reviewed ground truth; risk weights are judgment, not calibrated probability.
- The current 14-case evaluation is deterministic, agent-reviewed and separate from the five historical fixtures. It does not measure NVIDIA model accuracy.
- AI refinement transmits the chosen request to NVIDIA NIM. Client replies are analyzed in-browser. No app account or persistent brief storage exists.
- The PDF action delegates to the browser print dialog.
