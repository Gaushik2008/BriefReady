# BriefReady

> Most tools fill in the blanks. BriefReady refuses to.

Evidence-grounded requirement intelligence, feasibility planning and scope management for freelancers and small software teams.

**Developer:** Gaushik Kumar G · **Team:** SoloLeveling

[Live product](https://brief-ready-xi-teal.vercel.app/) · [Demo guide](ROUND3_DEMO_GUIDE.md) · [Feature matrix](ROUND3_FEATURE_MATRIX.md) · [Verification](ROUND3_VERIFICATION_REPORT.md)

## Product capabilities

- Automatic NVIDIA NIM analysis with a clearly labelled deterministic fallback.
- Source-linked evidence verification, contextual requirement classification and unsupported assumption rejection.
- Explainable risk scoring (0–100), quotation readiness and prioritized adaptive clarification.
- Dependency-aware effort, cost and timeline estimation with configurable assumptions and full-scope, MVP and phased scenarios.
- Local project persistence, version comparison, scope-change impact analysis and structured client documentation.

## Evaluation and engineering evidence

| Evaluation | Result |
|---|---:|
| Distinct frozen synthetic client requests | 1,000 |
| Mandatory frozen validation assertions | 13,025 |
| Frozen complete-request pass rate | 948/1,000 (94.8%) |
| Frozen assertion agreement | 12,907/13,025 (99.09%) |
| Separately adjudicated v3 request agreement | 1,000/1,000 (100%) |
| Separately adjudicated v3 assertion agreement | 13,011/13,011 (100%) |
| Cycle-5 development classification checks | 598/598 |

The benchmark uses the deterministic offline engine, not live NVIDIA inference. Adjudicated labels are agent-reviewed, not independently human-validated; the adjudicated score does not replace the original frozen result. The development set was used for tuning and is not an independent holdout. These are over 13,000 validation assertions, not 10,000 distinct client requests.

See [benchmark results](docs/BENCHMARK_RESULTS.md), [methodology](docs/BENCHMARK_METHODOLOGY.md), [frozen results](evaluation/frozen-1000-results.json) and [adjudicated v3 results](evaluation/adjudicated-v3-results.json).

A previously verified Round 3 release passed 363 unit tests and 153 browser tests across Chromium, Firefox and WebKit. See the [verification report](ROUND3_VERIFICATION_REPORT.md) for release-specific evidence. These historical results are not a fresh production test.

## Architecture and limitations

React, Vite and Tailwind CSS provide the browser interface. A Vercel serverless API calls NVIDIA NIM with server-only credentials. Deterministic engines validate evidence and calculate risk, readiness and feasibility. IndexedDB stores explicitly saved projects locally.

Risk and effort estimates are advisory heuristics. Independent freelancer validation, fresh holdout evaluation and current live NVIDIA performance measurement remain outstanding. See [known limitations](ROUND3_LIMITATIONS.md).

## Getting started

Use Node 22.13+ and run `npm ci` then `npm run dev`. Analyze a request, inspect Evidence, compare Feasibility options and use Projects to save versions. Changes & reports compares proposed scope against an internal approval. See [judge walkthrough](ROUND3_DEMO_GUIDE.md), [verification](ROUND3_VERIFICATION_REPORT.md) and [limitations](ROUND3_LIMITATIONS.md).

Saved versions include client messages and history in IndexedDB on this browser profile. Save explicitly before leaving. Deleting site data removes these projects. JSON backups contain readable sensitive information. AI refinement sends text through the Vercel function to NVIDIA. Use `npx vercel dev` with server-only configuration to enable it locally.

Run `npm test`, `npm run evaluate:round3` (needs Git history including 52148e5), `npm run lint`, `npm run build` and `E2E_ALL_BROWSERS=1 npm run test:e2e` after installing Playwright browsers. Use `node scripts/demo3.mjs` to regenerate the synthetic demo.

## Historical Round 2 specification

The following material describes Round 2. Its in-memory storage statements apply to the historical release.

# BriefReady

> **Most tools fill in the blanks. BriefReady refuses to.**

Paste a client's project request and get a draft brief that separates what was **stated** from what is **vague** or **missing**, with every stated point tied to the client's own words.

**Team:** SoloLeveling · **Lead & developer:** Gaushik Kumar G

See the [Round 2 feature matrix](ROUND2_FEATURE_MATRIX.md), [demo guide](ROUND2_DEMO_GUIDE.md), and [verification report](ROUND2_VERIFICATION_REPORT.md) for implemented behavior, judge walkthrough and evidence. The [development report](DEVELOPMENT_REPORT.md) retains the implementation and rollout history.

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

**Core rule: no quote, no guess.** Extracted decisions carry source text, or they stay *Missing* and read "To be confirmed". Review how each quote was interpreted before relying on it.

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
| 3 | "Make my site look better and faster." | 1 · 3 · 3 | 6 | 70 |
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
| Case, whitespace and Unicode presentation | Matching accepts formatting equivalents and returns a slice of the original request. |
| Changed words, even small edits | Rejected. The validator does not use stemming or edit distance. |
| Split phrase ("launch … by 15 March") | At most two fragments must occur in order. The displayed evidence includes the original words between them. |
| Unrelated or invented evidence | Rejected when the quote is absent or the category check detects a mismatch. The results include the drop count. |
| Quantities, dates and currencies | The comparison preserves signs, currency symbols and date separators. Recognised thousands grouping may be normalised. |
| Ambiguous or disputed evidence | Rules and contextual checks use Unclear for detected alternatives, negation and qualifiers. They are heuristic and can miss unusual phrasing. |

## 9. Reply Loop and Audit Trail

An approximate budget such as “around ₹60,000” stays unclear until the client confirms a limit. The example below uses a firm amount.

When the client answers, paste the reply back. Example:

> Client reply: "Live by 20 Jan, budget is ₹60,000, need a contact form and payments."

| Decision | Before | After | Quote from the reply |
|---|---|---|---|
| Deadline | Unclear | Confirmed | "Live by 20 Jan" |
| Budget | Missing | Confirmed | "budget is ₹60,000" |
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
| LLM | NVIDIA NIM chat completions, bounded response and validated JSON |
| Deterministic logic | Rules for numbers, dates, currencies, page counts |
| Hosting | Vercel |
| Sharing | Copy questions for email or messaging, download Markdown or text, or print the client brief to PDF |

**Data sources:** only the text the user pastes (held in memory), the fixed seven-decision checklist, and PMI figures on the evidence slides. No scraping, no stored client data.

## 13. Responsible Design: Privacy, Security, Accuracy, Oversight

| Area | Commitments |
|---|---|
| **Privacy** | BriefReady has no accounts, database or browser persistence. Request content is not logged; privacy-preserving extraction diagnostics record request ID, outcome, attempt count, provider status and elapsed time only. When enabled, extraction sends text to NVIDIA. Check your provider agreement and retention settings before processing sensitive client material. |
| **Security** | Server-side credentials, same-origin browser calls, JSON-only input, request and response caps, timeouts, bounded per-instance rate limit and plain-text rendering. JSON separation and evidence checks reduce prompt injection risk. They do not provide immunity. |
| **Accuracy** | Normalized source spans, numeric safeguards and category-support checks catch unsupported evidence; they do not prove semantic correctness. Read each quote and clarify contradictions before quoting. Missing items read "To be confirmed". |
| **Human oversight** | Every line is editable. Nothing is sent automatically; the user copies and sends. The risk score advises; the user decides whether to quote. |

## 14. Getting Started

Use Node.js 22. **Analyze request** starts AI analysis automatically and shows a Waiting state until it finishes. Live AI requires `NVIDIA_API_KEY` and `LLM_MODEL`; if unavailable, a clearly labelled local analysis runs in the browser and the UI explains that it was locally analysed.

```bash
# 1. Clone
git clone https://github.com/Gaushik2008/BriefReady.git
cd BriefReady

# 2. Install
npm ci

# 3. Configure environment (never commit this file)
cp .env.example .env
# set the LLM provider key, e.g. NVIDIA_API_KEY=...

# 4. Run locally (Vercel CLI runs the front end and the serverless function together)
npx vercel dev

# 5. Build
npm run build
```

`npm run dev` runs the UI in rules-only mode without Vercel. The Vercel CLI links the app and serves both the UI and API. Set server variables on the intended Vercel environment (Preview or Production) and keep the key out of any `VITE_*` variable.

Server environment variables:

| Variable | Purpose |
|---|---|
| `NVIDIA_API_KEY` | LLM provider key; server-side only |
| `LLM_MODEL` | Model ID enabled for the NVIDIA NIM account. Intended model: `nvidia/nemotron-3.5-lightning-30b-a3b` (NVIDIA Nemotron 3.5 Lightning, from its build.nvidia.com page). Set it in Vercel; confirm with `npm run live-check` |
| `MAX_INPUT_CHARS` | Optional server cap, default and maximum 4,000 UTF-16 code units |
| `RATE_LIMIT_PER_MIN` | Optional requests per minute per IP and function instance, default 10, maximum 120 |
| `LLM_MAX_TOKENS` | Optional output limit, default 2,000, maximum 4,000 |
| `LLM_TIMEOUT_MS` | Optional provider deadline, default 20,000 ms, maximum 25,000 ms |
| `LLM_EXTRA_BODY` | Optional JSON; only `chat_template_kwargs` is accepted from it |

Run `npm run lint`, `npm test`, `npm run evaluate:round2`, and `npm run build` before a pull request. The separate evaluation set records agent-reviewed expected outcomes, not human-reviewed ground truth; it makes no live provider calls. Linting uses ESLint 10.17 and the native JSX reference handling. For browser tests, run `npx playwright install chromium` and `npm run test:e2e`. With Firefox and WebKit installed, run `E2E_ALL_BROWSERS=1 npm run test:e2e`. A local Chromium can be selected with `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. The browser tests intercept extraction and need no provider key. The API retries at most once for selected transient upstream/network failures within its bounded timeout; authentication and validation failures are not retried.

For release, verify the Vercel preview exercises the Node function and real NVIDIA model, then run `npm run live-check -- https://your-preview.example` with the synthetic fixtures. The reference targets predate independent reviewer validation. Investigate differences rather than calibrating to one model run. For a deployment-wide request limit use a Vercel Firewall rule if available for the project and verify it in Preview. The in-process limiter cannot enforce a global quota across instances. Roll back by promoting the previous verified Vercel deployment or reverting the merged release and redeploying. Export any active draft before reloading.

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
│   │   ├── validator.js      # Normalise and locate exact source spans
│   │   ├── checklist.js      # Seven decisions, weights, priorities
│   │   ├── risk.js           # Risk = 100 × Σ(w × s) ÷ Σw, bands
│   │   ├── questions.js      # Prioritised question builder
│   │   └── replyLoop.js      # Re-check, diff, audit trail, undo
│   ├── components/           # Input, DecisionTable, Brief editor, Questions, AuditTrail
│   ├── App.jsx
│   └── main.jsx
├── evaluation/               # Agent-reviewed Round 2 cases and reproducible results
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
4. **Validator module:** normalise formatting, resolve up to two fragments to the original text, and report dropped evidence.
5. **Labeller:** merge rules and LLM output, assign Confirmed / Unclear / Missing, fill gaps from the checklist as Missing ("To be confirmed").

**Done when:** all five synthetic fixtures match the documented deterministic expectations and no invented items pass the validator. Historical model-derived labels are reference targets, not independent reviewer truth.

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
3. Review quote normalization against human-labelled requests; keep altered facts and unsupported quotes rejected.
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

- **Instant by default.** "Analyze request" runs the rules, the keyword patterns and the quote validator in the browser. No network, so nothing is sent anywhere. Client replies use the same instant path.
- **AI analysis is automatic.** Selecting "Analyze request" sends the text to the model at once. While it runs, requirements show Waiting and no risk, readiness or questions are calculated. If AI fails, the clearly labelled local rules-based analysis replaces it. Replies are read with the same local rules and validator.
- **What the instant read can miss.** It recognises exact numbers and dates, vague words, named features, page lists, a dark theme or brand guide, "customers should be able to ...", and similar plain statements. Unusual phrasing needs the AI step. It never confirms anything it cannot quote.
- **Repeat AI reads are instant.** An AI answer for a text already refined in this tab is cached in memory.
- **The AI call fails fast.** The function stops waiting on the model after `LLM_TIMEOUT_MS` (default 20000). Optional environment settings: `LLM_MAX_TOKENS` (default 2000) and `LLM_EXTRA_BODY`, a JSON object merged into the model request, for example `{"chat_template_kwargs":{"enable_thinking":false}}` to turn off reasoning on models that support it (model-specific; check with `npm run live-check`). The biggest lever is the model: a smaller, non-reasoning model answers in a fraction of the time.
