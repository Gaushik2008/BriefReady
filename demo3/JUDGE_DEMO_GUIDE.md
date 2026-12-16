# Judge Demo Guide: E-commerce Website with AI Recommendations

## Overview

This guide walks through the **Judge Demo** project (`judge-demo-project.json`) — an authentic, end-to-end BriefReady project demonstrating the exact continuous scenario specified in Phase 10 of Operation Top 3.

**Load it in BriefReady:** Open the Projects panel → Import → Select `demo3/judge-demo-project.json`

---

## The Scenario (Phase 10 Specification)

> A client requests: **"Build an e-commerce website quickly. My budget is ₹50,000."**
>
> BriefReady should:
> - Extract supported requirements
> - Identify uncertainty
> - Show source evidence
> - Generate prioritized clarification questions
>
> Client replies: **"I need 100 products, online payments, customer accounts and an admin dashboard. Launch within three weeks."**
>
> BriefReady should:
> - Update requirements
> - Identify dependencies
> - Evaluate effort
> - Detect potential budget and timeline constraints
> - Recommend alternative delivery plans
>
> Compare: **Full scope • MVP • Phased delivery**
>
> Client then replies: **"Also add AI product recommendations, but keep the same budget."**
>
> BriefReady should:
> - Detect scope expansion
> - Calculate potential impact
> - Preserve the approved baseline
> - Generate a structured change request
> - Show requirement history
>
> Finally:
> - Save the project
> - Restore the project after reload
> - Generate a versioned client approval document

---

## Version Walkthrough

### Version 1 — Initial Request (Risk: 71/100 • High)
**Input:** `"Build an e-commerce website quickly. My budget is ₹50,000."`

| Decision | Status | Evidence |
|----------|--------|----------|
| Type | Missing | Not stated |
| Style | Unclear | "quickly" (keyword match — weak evidence) |
| Deadline | Unclear | "quickly" (keyword match — weak evidence) |
| Scope | Missing | Not stated |
| **Budget** | **Confirmed** | **"budget is ₹50,000"** ✓ |
| Content & Assets | Missing | Not stated |
| Audience & Goal | Missing | Not stated |

**Risk Factors:** 4 missing, 1 unclear → **Do not quote yet**

**Key Demo Point:** BriefReady *refuses to fill in the blanks*. Only the budget is confirmed. Everything else shows "To be confirmed" with explicit evidence citations.

---

### Version 2 — First Reply (Risk: 51/100 • Medium)
**Input:** `"I need 100 products, online payments, customer accounts and an admin dashboard. Launch within three weeks."`

**Changes detected:**
- **Deadline:** `unclear "quickly"` → `confirmed "within three weeks"` (resolved)
- **Scope:** `missing` → `confirmed "100 products, online payments, customer accounts and an admin dashboard"` (resolved)

| Decision | Status | Evidence |
|----------|--------|----------|
| Type | Missing | Not stated |
| Style | Unclear | "quickly" (original keyword) |
| **Deadline** | **Confirmed** | **"within three weeks"** ✓ |
| **Scope** | **Confirmed** | **"100 products, online payments, customer accounts and an admin dashboard"** ✓ |
| **Budget** | **Confirmed** | **"budget is ₹50,000"** ✓ |
| Content & Assets | Missing | Not stated |
| Audience & Goal | Missing | Not stated |

**Risk dropped from 71 → 51** (Medium: "Ask first")

**New Scope Items Added (auto-detected):**
1. Product catalog (100 products) — needs DB, search, filtering
2. Online payments — gateway integration, security, refunds
3. Customer accounts — auth, profiles, order history
4. Admin dashboard — second interface, login, data management

**Key Demo Point:** Scope expansion detected automatically. Each item shows *why* it matters (dependency reasoning). Risk recalculated in real-time.

---

### Version 3 — Approved Baseline + AI Expansion (Risk: 58/100 • Medium)
**Input:** `"Also add AI product recommendations, but keep the same budget."`

**Changes detected:**
- **Scope:** Expanded to include `"AI product recommendations"` (kind: expanded)
- **Conflict detected:** Budget ₹50,000 vs. added AI recommendations (ML model, training pipeline, real-time inference, A/B testing)

| Decision | Status | Evidence |
|----------|--------|----------|
| Type | Missing | Not stated |
| Style | Unclear | "quickly" |
| **Deadline** | **Confirmed** | **"within three weeks"** ✓ |
| **Scope** | **Confirmed** | **"100 products, online payments, customer accounts, admin dashboard and AI product recommendations"** ✓ |
| **Budget** | **Confirmed** | **"budget is ₹50,000"** ✓ |
| Content & Assets | Missing | Not stated |
| Audience & Goal | Missing | Not stated |

**Conflict Panel Shows:**
> ⚠️ **Budget vs. Scope Conflict** (open)
> - Previous: "Budget confirmed at ₹50,000 with scope: 100 products, online payments, customer accounts and an admin dashboard"
> - Incoming: "Add AI product recommendations but keep the same budget"
> - Status: **Open** — requires resolution

**Key Demo Point:** BriefReady *preserves the approved baseline* (v3 is approved by "Demo Reviewer") while tracking the expansion. The conflict is explicit, not hidden.

---

### Version 4 — Restored & Deferred (Risk: 51/100 • Medium)
**Input:** `"Let's defer AI recommendations to phase two. Focus on core e-commerce first."` (restored from v3)

**Changes detected:**
- **Scope:** AI recommendations **deferred** to future phase (kind: deferred)
- Conflict **resolved as superseded** (client accepted deferral)

| Decision | Status | Evidence |
|----------|--------|----------|
| Type | Missing | Not stated |
| Style | Unclear | "quickly" |
| **Deadline** | **Confirmed** | **"within three weeks"** ✓ |
| **Scope** | **Confirmed** | **"100 products, online payments, customer accounts and an admin dashboard"** ✓ |
| **Budget** | **Confirmed** | **"budget is ₹50,000"** ✓ |
| Content & Assets | Missing | Not stated |
| Audience & Goal | Missing | Not stated |

**Risk back to 51/100** (Medium)

**Version History Shows:**
- v1: Initial (71/100 High)
- v2: Scope + deadline resolved (51/100 Medium)
- v3: **Approved** · AI added · Conflict open (58/100 Medium)
- v4: **Restored from v3** · AI deferred · Conflict superseded (51/100 Medium)

**Key Demo Point:** Full requirement history with restore capability. The approved baseline (v3) is preserved; v4 is a new draft restoring from it.

---

## What to Demonstrate Live

### 1. Evidence Inspection (DecisionTable)
Click **"Why?"** on any row → see the exact quote, source (keywords/reply), evidence strength, and reasoning.

### 2. Scope Boundaries (ScopePanel)
Three columns: **Included** • **Excluded** • **Needs Agreement** • **Later Phase**
- AI recommendations appears in **Later phase** in v4
- Every item quotes the client directly

### 3. Risk Factors (RiskFactors)
Shows *what's pulling the score up*, biggest first:
- Missing: Type, Content, Audience
- Unclear: Style
- Each has a "Reduce" action and "Why it matters" expandable

### 4. Readiness Panel (ReadinessPanel)
6 dimensions with evidence quotes:
- Requirements clarity • Scope definition • Budget alignment • Timeline feasibility • Technical dependencies • Content readiness

### 5. Feasibility Dashboard (Plan tab)
Three scenarios compared:
| Scenario | Effort | Cost (INR) | Timeline | Risk | Readiness |
|----------|--------|------------|----------|------|-----------|
| **Full** | 180–360h | 162K–324K | 30–60 days | 51 | 65% |
| **MVP** | 90–180h | 81K–162K | 15–30 days | 42 | 72% |
| **Phased** | 60–120h | 54K–108K | 10–20 days | 38 | 78% |

**Budget check:** ₹50,000 budget → **Shortfall** in all scenarios (flags dependency: "Budget may be insufficient")

### 6. Change Request (Changes tab)
Structured diff between approved v3 and current v4:
- Budget: confirmed → confirmed (unchanged)
- Scope: expanded → deferred (AI moved to later phase)
- Conflict: open → superseded

### 7. Client Brief (Brief tab → Download client Markdown)
Generates a professional client-ready document with:
- Confirmed requirements (quoted)
- Unclear items (with client's words)
- Missing items ("To be confirmed")
- Included/Excluded scope
- Timeline & Budget (quoted)
- Acceptance criteria (draft)
- **Approval signature block** (client name, signature, date lines)

### 8. Project Persistence
- Export workspace → `BriefReady-project.json`
- Refresh page → Import → Project restored with all versions
- Version comparison: select v2 vs v4 → see every field diff highlighted

---

## Demo Script (3 minutes)

| Time | Action | What Judges See |
|------|--------|-----------------|
| 0:00 | Load project | Version history: 4 versions, v3 approved |
| 0:15 | Click v1 | High risk (71), only budget confirmed |
| 0:30 | Click v2 | Risk drops to 51, scope + deadline resolved |
| 0:45 | Click v3 | **Approved baseline** · AI added · **Conflict detected** |
| 1:00 | Click v4 | Restored from v3 · AI deferred · Conflict resolved |
| 1:15 | Open **DecisionTable** | Click "Why?" → evidence panel with exact quotes |
| 1:30 | Open **ScopePanel** | AI recommendations in "Later phase" column |
| 1:45 | Open **Plan tab** | Three scenarios side-by-side, budget shortfall flagged |
| 2:00 | Open **Changes tab** | Structured diff: approved vs current |
| 2:15 | **Brief tab** → Download Markdown | Client-ready document with signature block |
| 2:30 | Export → Refresh → Import | Full persistence & restore demonstrated |
| 2:45 | Version compare v2 vs v4 | Every change highlighted in amber |

---

## Files in `demo3/`

| File | Purpose |
|------|---------|
| `judge-demo-project.json` | **Main demo project** (4 versions, approved baseline, conflict, restore) |
| `project.json` | Original Orchid Studio demo (3-reply conversation) |
| `conversation.txt` | Plain text conversation for Orchid Studio |
| `Project-brief.md` | Generated brief for Orchid Studio |
| `Scope-baseline.md` | Scope boundaries for Orchid Studio |
| `Feasibility-summary.md` | Feasibility for Orchid Studio |
| `Quotation-readiness.md` | Readiness for Orchid Studio |
| `Change-request.md` | Change request for Orchid Studio |
| `Clarification-report.md` | Clarification questions for Orchid Studio |
| `Client-approval.md` | Approval document for Orchid Studio |
| `comparison.json` | Version comparison data |
| `scenarios.json` | Feasibility scenarios |
| `JUDGE_DEMO_GUIDE.md` | **This file** |

---

## Key Differentiators Demonstrated

1. **Evidence-grounded** — Every confirmed item cites the client's exact words
2. **Explicit uncertainty** — "Unclear" and "Missing" are first-class states, not hidden
3. **Traceability** — Version history shows *who said what when* with full diffs
4. **Scope accountability** — Expansions, deferrals, and conflicts tracked explicitly
5. **Feasibility intelligence** — Scenarios compared with budget/timeline reality checks
6. **Persistent workspace** — Survives reload, export/import, version restore
7. **Client-ready output** — Professional brief with approval signature block

---

## Load Instructions

1. Open BriefReady at `http://localhost:5173` (or deployed URL)
2. Click **Projects** panel (bottom left)
3. Click **Import project as a copy**
4. Select `demo3/judge-demo-project.json`
5. Project loads at **Version 4** (current draft restored from approved v3)
6. Use **Version History** in Projects panel to navigate v1–v4
7. Click **Compare version** dropdowns to diff any two versions