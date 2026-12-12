# BriefReady

> **Most tools fill in the blanks. BriefReady refuses to.**

Paste a client's project request and get a draft brief that separates what was **stated** from what is **vague** or **missing**, with every stated point tied to the client's own words.

**Team:** SoloLeveling · **Lead & developer:** Gaushik Kumar G · **Status:** Phases 0 to 3 built and tested; Phase 4 (real-user testing, deploy) pending

---

## Table of Contents

1. [The Problem](#1-the-problem)
2. [What BriefReady Does](#2-what-briefready-does)
3. [Who It Is For](#3-who-it-is-for)
4. [Features](#4-features)
5. [How It Works: End-to-End Flow](#5-how-it-works-end-to-end-flow)
6. [The Seven Decisions](#6-the-seven-decisions)
7. [Risk Score Engine](#7-risk-score-engine)
8. [Engine Logic: Rules, LLM, Validator, Checklist](#8-engine-logic-rules-llm-validator-checklist)
9. [Reply Loop and Audit Trail](#9-reply-loop-and-audit-trail)
10. [Client Question Prioritisation](#10-client-question-prioritisation)
11. [Architecture](#11-architecture)
12. [Tech Stack](#12-tech-stack)
13. [Responsible Design](#13-responsible-design-privacy-security-accuracy-oversight)
14. [Getting Started](#14-getting-started)
15. [Proposed Project Structure](#15-proposed-project-structure)
16. [Sequential Work Order for Contributors](#16-sequential-work-order-for-contributors)
17. [Testing and Success Targets](#17-testing-and-success-targets)
18. [Roadmap](#18-roadmap)
19. [Contributing](#19-contributing)
20. [AI Use Log](#20-ai-use-log)

---

## 1. The Problem

Vague requests cause expensive misunderstandings. Take one sentence:

> "Build a modern website quickly."

| Reader | Interprets it as |
|---|---|
| Builder | 3-page template site, 2 weeks |
| Client | Custom store with payments, 2 days |

Evidence from the Project Management Institute (PMI):

- **47%** of unsuccessful projects missed their goals because of inaccurate requirements management (PMI, 2013).
- **US$135M** is unrecoverable for every US$1B spent on a failed project (PMI, 2013).
- In PMI's 2018 list of primary causes of project failure, four of the top six are about changing or unclear goals: change in org. priorities (39%), change in project objectives (37%), inaccurate requirements (35%), inadequate vision or goal (29%). Inaccurate cost estimates (28%) and time estimates (25%) follow.

### Hypotheses we are testing

| ID | Hypothesis | Meaning |
|---|---|---|
| H1 | Under-quoting | A fixed price is sent before deadline, scope and budget are clear. |
| H2 | Scope creep | Features appear after the proposal because scope was never pinned down. |
| H3 | Chat threads | Content and audience details arrive piecemeal over days of messages. |

## 2. What BriefReady Does

Given a client's pasted request, BriefReady:

1. Extracts the points the client actually stated, each with an **exact quote**.
2. Labels each of **seven fixed decisions** as **Confirmed**, **Unclear** or **Missing**.
3. Shows two readings of the request (builder vs client) and a **risk score from 0 to 100**.
4. Produces a **prioritised list of questions** to send the client as they are.
5. Lets you paste the client's reply and see exactly what changed, with an audit trail.

**Core rule: no quote, no guess.** Nothing is invented. Gaps are shown as *Missing* and read "To be confirmed".

## 3. Who It Is For

- **Primary user:** a freelance web developer or a studio of up to 10 people who reads, quotes and builds, with no analyst or project manager in between.
- **Client:** answers the questions but never needs the tool.
- **Setting:** requests arrive by email, WhatsApp, form or call notes (a line or two, no template). The tool is used in a browser on a laptop just before replying.
- **Output:** a clarifying message and a draft brief, **not a contract**.
- **Friction:** no install, no account. Paste and go.

## 4. Features

### MUST (core)

- [x] Paste a request and extract points with source quotes
- [x] Confirmed / Unclear / Missing labels for the seven decisions
- [x] Quote validator (drops anything not found in the request)
- [x] Risk score with Low / Medium / High bands
- [x] Prioritised client questions with one-click copy (all, or P1 only)
- [x] Editable brief and checklist (confirmed items only)

### SHOULD

- [x] Two readings: builder vs client
- [x] Reply loop with change log (audit trail, undo)
- [x] Download the brief as Markdown or text

### LATER

- [ ] Gmail or WhatsApp add-on
- [ ] Saved templates

## 5. How It Works: End-to-End Flow

```
Paste client request
        |
        v
Extract points (rules + LLM, with quotes)
        |
        v
Quote found in request? --no--> Discard item (count + show "N items dropped")
        | yes
        v
Label each decision: Confirmed / Unclear / Missing
        |
        +--> Two readings + risk score
        v
Editable brief + checklist (confirmed only)
        |
        v
Prioritised client questions  --> user copies and sends
        |
        v
Client answers (reply loop) --> re-checked: Missing becomes Confirmed
        |
        +--> back to "Extract points" for the reply text
```

Quote rules per label:

- **Confirmed / Unclear:** must carry an exact quote from the request.
- **Missing:** flagged from the seven-decision checklist, has no quote, reads "To be confirmed".

## 6. The Seven Decisions

Every request is evaluated against this fixed checklist:

| # | Decision | Weight (w) | Priority |
|---|---|---|---|
| 1 | Type | 1 | n/a |
| 2 | Style | 1 | P3 |
| 3 | Deadline | 3 | P1 |
| 4 | Scope | 3 | P1 |
| 5 | Budget | 3 | P1 |
| 6 | Content and assets | 2 | P2 |
| 7 | Audience and goal | 2 | P2 |

## 7. Risk Score Engine

```
Risk = 100 × Σ(w × s) ÷ Σw
```

- **s (status score):** Confirmed = 0, Unclear = 0.5, Missing = 1
- **w (cost if guessed wrong):** 3 for Deadline, Scope, Budget; 2 for Content and assets, Audience and goal; 1 for Type, Style

| Band | Score | Advice |
|---|---|---|
| Low | 0 to 30 | Ready to quote |
| Medium | 31 to 60 | Ask first |
| High | 61 to 100 | Do not quote yet |

### Worked example: "Build a modern website quickly."

| Decision | Status | Quote | s | w | w × s |
|---|---|---|---|---|---|
| Type | Confirmed | "website" | 0 | 1 | 0 |
| Style | Unclear | "modern" | 0.5 | 1 | 0.5 |
| Deadline | Unclear | "quickly" | 0.5 | 3 | 1.5 |
| Scope | Missing | none | 1 | 3 | 3 |
| Budget | Missing | none | 1 | 3 | 3 |
| Content and assets | Missing | none | 1 | 2 | 2 |
| Audience and goal | Missing | none | 1 | 2 | 2 |
| **Total** | | | | **15** | **12** |

`12 ÷ 15 × 100 = 80` → **High: ask before quoting**.

### Reference test requests

Use these as fixtures for unit and observation tests:

| # | Request | C · U · M | Questions | Risk |
|---|---|---|---|---|
| 1 | "Add AI to our app." | 0 · 1 · 6 | 7 | 97 |
| 2 | "Build a modern website quickly." | 1 · 2 · 4 | 6 | 80 |
| 3 | "Make my site look better and faster." | 2 · 2 · 3 | 5 | 67 |
| 4 | "We need an online store for our bakery, launch by 15 March, budget ₹50,000." | 3 · 2 · 2 | 4 | 37 |
| 5 | "Redesign our landing page to the attached brand guide: 3 sections, 5 working days, ₹20,000." | 5 · 1 · 1 | 2 | 20 |

(C = Confirmed, U = Unclear, M = Missing)

## 8. Engine Logic: Rules, LLM, Validator, Checklist

The pipeline runs in four stages, in this order:

1. **Rules (run first).** Deterministic catch of explicit numbers, dates, currencies and page counts, e.g. "5 pages", "₹50,000", "by 15 March". Fast, and the same answer every time.
2. **LLM (runs second).** Reads nuanced phrasing and flags vague words such as "modern" or "ASAP". Returns **strict JSON** with a quote for each point.
3. **Validator (checks both).** Looks for every quote in the pasted text. Anything it cannot find is dropped, and the drop is counted and shown.
4. **Checklist (fills the gaps).** Any of the seven decisions with no valid quote becomes **Missing** and reads "To be confirmed".

### Validator edge cases

The validator must avoid false drops while still blocking invented requirements.

| Case | Behaviour |
|---|---|
| Typo, odd spacing, curly quotes | Text and quote are normalised (case, spaces, punctuation, Unicode), then fuzzy-matched at **90% similarity or better**. Kept and marked "approximate match". |
| Inflection ("pay" vs "payments") | Words are compared by stem so a changed ending still matches. The brief always shows the original words from the request. |
| Split phrase ("launch … by 15 March") | A quote may be up to **two fragments joined by "…"**. Each must match, in order. |
| Invented requirement ("needs a booking system") | No fragment found, so the item is dropped. "2 items dropped" is shown; the user can add one by hand. |
| Numbers and dates ("8 sections" vs "3 sections") | Any fragment containing a digit must match exactly. One changed digit is a different fact, not a typo, so it is never fuzzy-matched. |

## 9. Reply Loop and Audit Trail

When the client answers, paste the reply back. Example:

> Client reply: "Live by 20 Jan, budget around ₹60,000, need a contact form and payments."

| Decision | Before | After | Quote from the reply |
|---|---|---|---|
| Deadline | Unclear | Confirmed | "Live by 20 Jan" |
| Budget | Missing | Confirmed | "budget around ₹60,000" |
| Scope | Missing | Unclear | "a contact form and payments" (pages still not listed) |
| Risk score | 80 High | 40 Medium | Recalculated with the same formula |

**Audit trail** (kept in page memory and added to the downloaded brief; nothing is stored on a server):

```
Reply 1 · Deadline: Unclear → Confirmed
Reply 1 · Budget: Missing → Confirmed
Reply 1 · Scope: Missing → Unclear
Reply 1 · Risk score: 80 → 40
```

**Update rules:**

- A status changes only if its new quote is found in the reply, using the same validator.
- Decisions the reply does not mention keep their old status and quote.
- The user can undo any change.

## 10. Client Question Prioritisation

One question is generated per Unclear or Missing decision.

| Priority | Meaning | Decisions |
|---|---|---|
| **P1** | Changes price or timeline | Deadline, Scope, Budget |
| **P2** | Changes the content plan | Content and assets, Audience and goal |
| **P3** | Refines the design | Style |

Example for "Build a modern website quickly.":

1. **Deadline (P1):** By what date must the site be live, and is that date fixed (an event, a launch) or flexible?
2. **Scope (P1):** Which pages and features are needed at launch: for example contact form, online payments, blog, login?
3. **Budget (P1):** What budget range have you set for this project?
4. **Content and assets (P2):** Do you already have the text, logo and photos, or should I create or source them?
5. **Audience and goal (P2):** Who will use the site, and what should a visitor do on it: call, book, buy?
6. **Style (P3):** You said "modern": can you share two or three sites you like, or one you dislike?

In the app, one click copies all questions, or P1 only. Answers pasted back are re-checked.

## 11. Architecture

```
Browser (React + Vite + Tailwind)          Serverless function (Vercel)        LLM API
  input · review · editor            --->    holds the API key            --->  strict JSON with quotes
  Quote validator (in browser)       <---                                  <---
```

- **No database.** Request text stays in memory; only the extraction call leaves the browser.
- The serverless function sits in front of the LLM so the provider can be swapped.
- The quote validator runs in the browser, so even a bad model response cannot add unquoted content to the brief.

## 12. Tech Stack

| Layer | Choice |
|---|---|
| Front end | React + Vite + Tailwind CSS |
| Back end | One Vercel serverless function |
| LLM | One LLM API (NVIDIA NIM planned), strict JSON output, provider swappable |
| Deterministic logic | Rules for numbers, dates, currencies, page counts |
| Hosting | Vercel |
| Sharing | Copy, email and WhatsApp share links (no inbox access) |

**Data sources:** only the text the user pastes (held in memory), the fixed seven-decision checklist, and PMI figures on the evidence slides. No scraping, no stored client data.

## 13. Responsible Design: Privacy, Security, Accuracy, Oversight

| Area | Commitments |
|---|---|
| **Privacy** | Nothing stored: no accounts, no database. Warning not to paste passwords, keys or personal data. Use an LLM setting that does not train on API data. |
| **Security** | API key stays in the serverless function. HTTPS only, input length cap, rate limit. Pasted text is treated as data, never instructions (prompt-injection safe). Output rendered as plain text. |
| **Accuracy** | Validator drops any item whose quote is not in the request. Dropped items are counted and shown. Missing items read "To be confirmed". |
| **Human oversight** | Every line is editable. Nothing is sent automatically; the user copies and sends. The risk score advises; the user decides whether to quote. |

## 14. Getting Started

> Without `NVIDIA_API_KEY` and `LLM_MODEL` the app still runs, using the deterministic rules only, and says so on screen. Run `npm test` before every push.

```bash
# 1. Clone
git clone https://github.com/Gaushik2008/BriefReady.git
cd BriefReady

# 2. Install
npm install

# 3. Configure environment (never commit this file)
cp .env.example .env
# set the LLM provider key, e.g. NVIDIA_API_KEY=...

# 4. Run locally (Vercel CLI runs the front end and the serverless function together)
npx vercel dev

# 5. Build
npm run build
```

Environment variables (proposed):

| Variable | Purpose |
|---|---|
| `NVIDIA_API_KEY` | LLM provider key; server-side only |
| `LLM_MODEL` | Model name and version, logged on selection |
| `MAX_INPUT_CHARS` | Input length cap |
| `RATE_LIMIT_PER_MIN` | Per-client rate limit |

## 15. Proposed Project Structure

```
BriefReady/
├── api/
│   └── extract.js            # Vercel serverless function: calls LLM, returns strict JSON
├── prompts/
│   ├── extraction.md         # Extraction prompt (versioned, dated)
│   └── questions.md          # Question-writing prompt (versioned, dated)
├── src/
│   ├── engine/
│   │   ├── rules.js          # Numbers, dates, currencies, page counts
│   │   ├── validator.js      # Normalise, fuzzy match (90%), stem match, split quotes
│   │   ├── checklist.js      # Seven decisions, weights, priorities
│   │   ├── risk.js           # Risk = 100 × Σ(w × s) ÷ Σw, bands
│   │   ├── questions.js      # Prioritised question builder
│   │   └── replyLoop.js      # Re-check, diff, audit trail, undo
│   ├── components/           # Input, DecisionTable, Brief editor, Questions, AuditTrail
│   ├── App.jsx
│   └── main.jsx
├── tests/
│   ├── fixtures/requests.json  # The five reference requests
│   ├── rules.test.js
│   ├── validator.test.js
│   └── risk.test.js
├── AI_USE_LOG.md
├── .env.example
├── package.json
└── README.md
```

## 16. Sequential Work Order for Contributors

Work through the phases **in order**. Each phase has a clear output and a "done when" check, and later phases depend on earlier ones. The percentages are the planned share of build time.

### Phase 0: Setup (before Phase 1) ✅ done

1. Scaffold React + Vite + Tailwind; add the `api/` serverless function folder.
2. Pin dependency versions in `package.json`; add `.env.example`; make sure `.env` is git-ignored.
3. Create `AI_USE_LOG.md` and the `prompts/` folder.
4. Add `tests/fixtures/requests.json` with the five reference requests from [section 7](#reference-test-requests).

**Done when:** `npx vercel dev` serves a blank page and a health-check API route.

### Phase 1: Parsing, rules, labels, quote check (30%) ✅ done

1. **Checklist module:** define the seven decisions, weights and priorities.
2. **Rules module:** detect explicit numbers, dates, currencies and page counts.
3. **Serverless function:** call the LLM with the extraction prompt; return strict JSON, each point with a quote; enforce input length cap, rate limit and HTTPS.
4. **Validator module:** normalise text, fuzzy match at ≥ 90%, stem comparison, two-fragment quotes joined by "…", count dropped items, mark "approximate match".
5. **Labeller:** merge rules and LLM output, assign Confirmed / Unclear / Missing, fill gaps from the checklist as Missing ("To be confirmed").

**Done when:** all five reference requests produce the expected C · U · M counts and no invented items pass the validator.

### Phase 2: Brief, checklist, questions (30%) ✅ done

1. Build the paste-input screen with the "do not paste passwords or personal data" warning.
2. Build the decision table showing status and source quote for each decision.
3. Build the editable brief and checklist (confirmed items only); every line editable; user can add an item by hand.
4. Build the question generator (one per Unclear or Missing decision, P1 / P2 / P3 ordering).
5. Add one-click copy (all, or P1 only) and show the "N items dropped" notice.

**Done when:** a pasted request yields an editable brief and a copy-ready question list.

### Phase 3: Two readings, risk score, reply loop (25%) ✅ done

1. Implement the risk score and bands exactly as in [section 7](#7-risk-score-engine); unit test against the worked example (80) and the five fixtures (97, 80, 67, 37, 20).
2. Add the two readings (builder vs client) view.
3. Build the reply loop: paste a reply, run the same validator, update statuses only where a new quote is found, keep the rest unchanged.
4. Add the audit trail and undo for each change.
5. Add download as Markdown or text, including the audit trail.

**Done when:** the reply-loop example moves the score from 80 to 40 and the audit trail matches section 9.

### Phase 4: Testing on real requests, polish (15%) 🔄 in progress (needs real users and deploy keys)

1. Run the five test requests and compare with reviewer labels.
2. Run usability tests (see [section 17](#17-testing-and-success-targets)).
3. Tune the 90% similarity and stem rules; track false drops; keep invented items at zero.
4. Calibrate risk weights against freelancers' own "would you quote?" answers.
5. Rewrite any question testers rate unclear.
6. Accessibility, error states, empty states, final copy review, deploy to Vercel.

**Done so far:** validator stress test (no false drops, no invented or one-digit near-miss quotes), accessibility pass (skip link, focus management, visible focus, named controls), reply errors shown beside the reply box.

**Still open:** items 1, 2, 4 and 5 need real freelancers (reviewer comparison, usability tests, weight calibration, question wording); item 6 needs a Vercel deploy with the two environment variables set.

**Done when:** all targets in section 17 are met.

## 17. Testing and Success Targets

| Target | Measure |
|---|---|
| **100%** | of Confirmed and Unclear lines carry a source quote |
| **< 60 s** | from paste to first draft brief |
| **≥ 80%** | of test users rate the questions usable |
| **≥ 90%** | of decisions two reviewers flag are also flagged by the tool |

Planned research that feeds these targets:

1. **Interviews:** 5 freelancers or studio owners, 20 minutes each (tests H1, H2, H3).
2. **Observation:** 3 to 5 freelancers read the five test requests and mark what is unclear; compare with the tool's labels (tests H1).
3. **Survey:** short form to freelancer communities, target 20 responses (tests H1, H2, H3).
4. **Usability test:** 5 users run the prototype; time to first draft and question usability (tests the tool).

## 18. Roadmap

| Round | Focus |
|---|---|
| Round 1 | The Plan (this README and the deck) |
| Round 2 and 3 | Edge-case quote matching, risk-weight calibration, question phrasing |
| Later | Gmail or WhatsApp add-on, saved templates |

## 19. Contributing

1. Check the issues list and pick a task from the **current phase** in [section 16](#16-sequential-work-order-for-contributors); do not start a later phase before the earlier one is done.
2. Create a branch from `main`: `feature/<phase>-<short-name>`, e.g. `feature/p1-validator`.
3. Keep changes small and focused; add or update tests for anything in `src/engine/`.
4. Non-negotiable invariants (a PR that breaks one will not be merged):
   - Every Confirmed or Unclear point carries an exact quote that the validator found in the source text.
   - Missing items never get a guessed value.
   - The API key never reaches the browser.
   - No request text is persisted anywhere.
   - Model output is rendered as plain text and never treated as instructions.
5. Log every AI-assisted change in `AI_USE_LOG.md` (date, tool, summary of the prompt, reviewer).
6. Open a pull request describing what changed, which phase it belongs to, and how you tested it.

## 20. AI Use Log

| Item | Used for | Logged how |
|---|---|---|
| Claude (Anthropic) | Drafting and restructuring the plan: risk-score formula, sample numbers, client questions, slide layout | Entry in `AI_USE_LOG.md` |
| LLM API (NVIDIA NIM) | Extraction of points and quotes in the product | Provider, model and version logged on selection |
| Prompts | Extraction prompt and question-writing prompt | Kept in the repo with version and date |
| Libraries | React, Vite, Tailwind CSS, Vercel serverless runtime | Versions pinned in `package.json` |
| Deck tooling | pptxgenjs, used to generate the plan deck | Listed in `AI_USE_LOG.md` |

**Rule:** every AI-assisted change is logged with the date, tool, a summary of the prompt, and who reviewed it. The author reviews and owns all output.

---

*BriefReady is an advisory tool. The risk score and draft brief help you decide what to ask before quoting; they are not a contract and do not replace your judgment.*

## Performance

The default read is instant and never leaves the browser. Measured on a laptop with Node:

| Work | Time |
|---|---|
| Instant read of a one-line request | under 2 ms |
| Instant read of a 4000-character request | about 10 ms |
| Rendering every results panel (server render, all components) | about 5 ms in total |
| Production bundle | about 77 kB gzipped |

- **Instant by default.** "Check this request" runs the rules, the keyword patterns and the quote validator in the browser. No network, so nothing is sent anywhere. Client replies use the same instant path.
- **Refine with AI is optional.** After a quick read, "Refine with AI" sends the text to the model for a deeper read (a few seconds, depending on the model). It is offered only before any client reply is added, because it replaces the quick read. If the AI fails, the quick read stays on screen.
- **What the instant read can miss.** It recognises exact numbers and dates, vague words, named features, page lists, a dark theme or brand guide, "customers should be able to ...", and similar plain statements. Unusual phrasing needs the AI step. It never confirms anything it cannot quote.
- **Repeat AI reads are instant.** An AI answer for a text already refined in this tab is cached in memory.
- **The AI call fails fast.** The function stops waiting on the model after `LLM_TIMEOUT_MS` (default 20000). Optional environment settings: `LLM_MAX_TOKENS` (default 2000) and `LLM_EXTRA_BODY`, a JSON object merged into the model request, for example `{"chat_template_kwargs":{"enable_thinking":false}}` to turn off reasoning on models that support it (model-specific; check with `npm run live-check`). The biggest lever is the model: a smaller, non-reasoning model answers in a fraction of the time.
- The bounded edit distance in the validator is property-tested against the plain version (3000 random pairs, zero disagreements).
