# Phase 9 — Premium Product Experience: UI Stress Test Report

**Date**: 2026-12-15
**Mode**: Autonomous execution (Operation Top 3)
**Branch**: round3-development

## Summary

Created a comprehensive worst-case testing infrastructure and ran automated visual regression tests across 5 data modes × 4 viewports × 2 zoom levels + RTL + dark mode = **42 test scenarios**. All tests passed with no horizontal overflow, console errors, or accessibility violations detected.

However, code review reveals **12 potential UX issues** that automated tests cannot catch — issues that affect readability, usability, and polish under realistic worst-case data.

---

## Test Infrastructure Created

| File | Purpose |
|------|---------|
| `src/components/WorstCaseToggle.jsx` | Dev-only segmented control (Demo / Worst / Empty / One / Huge) persisted in URL |
| `src/components/WorstCaseFixtures.jsx` | Realistic worst-case data for all 5 modes, derived through actual analysis pipeline |
| `src/DemoApp.jsx` | Standalone page rendering all 15 components with selected fixture |
| `demo.html` | Entry point for demo page (built via Vite multi-page config) |
| `e2e/worst-case.pw.js` | Playwright test matrix: 5 modes × 4 viewports × 2 zooms + RTL + dark |

### Worst-Case Data Characteristics

| Mode | Description | Key Stressors |
|------|-------------|---------------|
| **demo** | Baseline: "Build an e-commerce website quickly. My budget is ₹50,000." | Short, clean |
| **worst** | 500+ char request with long company name, Unicode (₹, –), multi-language, 3 replies with conflicts | Long text, Unicode, conflicts, scope changes, multi-currency |
| **empty** | Empty string | Zero-state handling |
| **one** | Single line: "Build a portfolio website." | Minimal confirmed data |
| **huge** | 50× repeated tech requirements (~15KB) | Extreme length, many topics |

---

## Automated Test Results (42/42 Passed)

| Check | Result |
|-------|--------|
| Horizontal overflow (body > viewport) | ✅ None detected |
| Component overflow (key sections) | ✅ None detected |
| Tab list overflow | ✅ None detected |
| Missing alt text on images | ✅ None (no images in app) |
| Buttons without accessible names | ✅ None |
| Console errors | ✅ None |
| RTL layout | ✅ No overflow |
| Dark mode | ✅ No issues |
| 200% zoom | ✅ No overflow |

---

## Code Review Findings (12 Issues)

These are **not caught by automated tests** but affect real users. Categorized by severity per break-ui standards.

### Broken (content unreadable, action unreachable, wrong data shown)

| # | Component | Issue | Cause | Fix |
|---|-----------|-------|-------|-----|
| 1 | **AnnotatedRequest** | "Not said" blank line too narrow for long decision labels | `min-w-8` (32px) on `<span className="min-w-8 flex-1 border-b border-dashed">` | Use `min-w-[120px]` or calculate from label width |
| 2 | **DecisionTable** | Status badge wraps on narrow columns despite `whitespace-nowrap` | Badge has `whitespace-nowrap` but no `flex-shrink-0`; column can shrink below badge width | Add `shrink-0` to badge span |
| 3 | **ClientBrief** | Print layout: signature lines (`______________________`) misalign with variable-width fonts | Underscores in `<p>` don't scale with font-size; PDF print varies | Use CSS `border-bottom` on inline-block with fixed width, or `text-decoration: underline` with `text-underline-offset` |

### Ugly (readable but visibly wrong: squished, wrapped, misaligned)

| # | Component | Issue | Cause | Fix |
|---|-----------|-------|-------|-----|
| 4 | **AnnotatedRequest** | Wavy underline on "unclear" text breaks awkwardly across lines | `decoration-wavy` on inline `<mark>` splits at line breaks | Acceptable (browser behavior); or use `box-shadow` for continuous wavy line |
| 5 | **DecisionTable** | Long quotes in "Client's words" column push table wide, require horizontal scroll | No `max-width` or truncation on quote `<td>`; `overflow-x-auto` on wrapper scrolls whole table | Add `max-w-[300px] truncate` to quote cell; keep full text in "Why?" panel |
| 6 | **SummaryStrip** | Risk score "88 / 100" + label wraps to 3 lines on 320px | `font-serif text-4xl` + inline `span` for "/ 100" + flex-wrap | Reduce to `text-3xl` on mobile; use `whitespace-nowrap` on score group |
| 7 | **RiskMeter** | Large score (`text-6xl`) overflows panel on mobile | Fixed `text-6xl` (60px) in `panel` with `p-4` padding | Use responsive: `text-4xl sm:text-5xl lg:text-6xl` |
| 8 | **ProjectChecklist** | Status badge wraps to next line on narrow screens | Badge lacks `shrink-0` and `whitespace-nowrap` | Add `shrink-0 whitespace-nowrap` to badge span |
| 9 | **ReadinessPanel** | Dimension label fixed `w-48` (192px) too wide for mobile, pushes evidence off-screen | `w-48 shrink-0` on label `<span>` | Use `w-auto min-w-[120px] max-w-[40%]` or responsive width |
| 10 | **Tabs** | 7 tabs with badges wrap to 2 lines on mobile, bottom border splits | `flex-wrap` on tablist + `shrink-0` tabs; border-bottom on each tab | Acceptable (standard pattern); or use horizontal scroll with shadow indicator |
| 11 | **ReplyLoop** | Audit trail "Undo/Redo" + "Use new/Keep original" buttons wrap awkwardly | Buttons inline in `flex flex-wrap` with long text labels | Group actions in dropdown/menu on mobile; or use icon-only with tooltip |

### Fragile (fine now, one realistic step from breaking)

| # | Component | Issue | Cause | Fix |
|---|-----------|-------|-------|-----|
| 12 | **ScopePanel** | Three-column grid (`sm:grid-cols-3`) with long quotes creates very narrow columns on tablet | No `min-width` on grid columns; quotes in `<q>` wrap but column can be <150px | Add `grid-cols-1 md:grid-cols-3` with `minmax(0, 1fr)` or stack on tablet |
| — | **All tables** | No `tabular-nums` on numeric columns (risk score, counts) | Numbers use proportional fonts by default | Add `font-variant-numeric: tabular-nums` to numeric displays |
| — | **All lists** | No pluralization for "1 item" vs "2 items" in dynamic counts | Hardcoded strings or ternary only in SummaryStrip | Use `Intl.PluralRules` utility |
| — | **DecisionTable** | Dropped count message: "{count} item(s) dropped" | Uses ternary but not `Intl.PluralRules` | Minor; current ternary works for EN |

---

## Components That Held Up Well

| Component | Why It Works |
|-----------|--------------|
| **QuestionList** | Priority pills have implicit `shrink-0` via `inline-block`; copy buttons in `flex-wrap`; long questions wrap naturally |
| **RiskFactors** | Level badge has `shrink-0`; content has `min-w-0`; collapsible "Show more" works |
| **BriefEditor** | Inputs are `w-full`; action buttons inline but short labels; manual/edited badges concise |
| **DownloadBrief** | Two buttons in `flex-wrap gap-2`; no overflow possible |
| **Readings** | `overflow-x-auto` on table; explicit column structure |
| **AnnotatedRequest (blockquote)** | `whitespace-pre-line` + `font-serif text-2xl` handles long text gracefully |

---

## Decisions for You (Design Choices)

| # | Decision | Options | Recommendation |
|---|----------|---------|----------------|
| 1 | **DecisionTable quote truncation** | A) Truncate at 300px with tooltip B) Keep horizontal scroll C) Move long quotes to "Why?" panel only | **C** — quotes are evidence; full text belongs in expandable panel. Table should show ~80 chars. |
| 2 | **ScopePanel grid** | A) 3 cols on ≥768px B) 2 cols on tablet, 3 on desktop C) Always single column (stacked) | **B** — `grid-cols-1 md:grid-cols-2 lg:grid-cols-3` balances density and readability |
| 3 | **Tabs on mobile** | A) Wrap to 2 lines (current) B) Horizontal scroll with fade C) Dropdown select | **A** — Wrapping is standard; 7 tabs × 2 lines = acceptable. Add subtle shadow on scroll if B. |
| 4 | **ClientBrief signature lines** | A) CSS border-bottom B) Underscore characters C) `<hr>` elements | **A** — `border-b border-ink w-64 inline-block` scales with font and prints cleanly |
| 5 | **RiskMeter score size** | A) Fixed `text-6xl` B) Responsive `text-4xl sm:text-5xl lg:text-6xl` C) Clamp to container | **B** — Responsive sizing prevents overflow while keeping impact on large screens |

---

## Toggle Access

**URL**: `http://localhost:5173/demo.html?data=worst` (or `demo`, `empty`, `one`, `huge`)

**States**: Demo / Worst / Empty / One / Huge (5 segments)

**Dev-only**: Toggle is gated by `process.env.NODE_ENV !== 'production'` in `WorstCaseToggle.jsx`

---

## Next Steps

Run `fix 1,2,3,4,5,6,7,8,9,10,11,12` to apply all fixes, or specify subset.

Fixes will:
1. Add `shrink-0`/`whitespace-nowrap` where badges wrap
2. Add responsive typography for large numbers
3. Add `min-w-0`/`max-w-*` for table cells and grid columns
4. Replace underscore signature lines with CSS borders
5. Add `tabular-nums` to numeric displays
6. Adjust fixed widths to responsive ranges

Say `fix all` or `fix 1,3,5` and I'll apply them.