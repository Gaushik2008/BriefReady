# BriefReady: demo script and pitch

Live app: https://brief-ready-xi-teal.vercel.app/

## Elevator pitch (20 seconds)

Freelancers get one-line project requests like "Build me a modern website, deliver it soon" and have to guess the rest. BriefReady reads the request and shows what the client actually said, underlined in their own words, what is vague, and what was never mentioned, left as blanks. Nothing is filled in: every stated point carries an exact quote, and anything it cannot quote is shown as missing. It then writes the questions to send, and when the client replies it shows what changed, what contradicts the original, and what quietly grew the scope.

## 2 minute 20 demo

**0:00 Problem (20 s).** Paste "Build me a modern website. Make it professional and deliver it soon." Say: nobody can safely start this. Which pages? What price? Soon is when?

**0:20 Analysis (30 s).** Click *Check this request*. Point at: the sentence with "modern" and "soon" marked vague, the blanks for scope, budget, content and audience, the risk reading (High: do not quote yet). Click a row to show its evidence: the exact words, or "not stated".

**0:50 Questions (30 s).** Scroll to the client questions. Priority 1 first (deadline, scope, budget), each with why it matters. Use *Copy P1 only*: this is a message you could send right now.

**1:20 Client reply (30 s).** Paste: "Actually, we need it within six weeks. Budget is ₹15,000. Also add an admin dashboard and online payments." Show: deadline and budget confirmed, risk drops, the admin dashboard and payments flagged as **scope grows** with the client's words, and the trail with undo. If the reply contradicts something already confirmed and has no change word ("actually", "instead"), show the **Conflict** with *Use new value* / *Keep original*.

**1:50 Result (30 s).** Show the scope boundaries (included, excluded by the client, needs agreement) and the draft acceptance criteria, then download the Markdown brief.

Close: "No quote, no guess."

## What to say if asked

- **Is the AI the product?** No. Rules and a quote validator do the trust work. The model proposes; any point whose quote is not in the request is dropped and counted.
- **What if the AI is down?** The app says so and still shows exact numbers and dates found by rules, plus vague words from keyword checks.
- **Where does the data go?** Nothing is stored. The pasted text goes to the AI service for extraction and nowhere else.

## Honest limits (say them before a judge asks)

- The risk score is an estimate from fixed weights. It is not a measured probability and has not been calibrated against real freelancers.
- Prompt v1.0 was checked live on five requests: it matched the plan's counts on 1 of 5, and the differences have not yet been judged by independent reviewers.
- No usability testing with real freelancers has been done yet.
- Scope-creep detection and exclusion detection use keyword lists and can miss unusual phrasing.
- English only.
