# FINAL_BUG_REGISTRY.md — Operation Top 3 Bug Registry

## Critical Defects (Must Fix)

| ID | Component | Description | Impact | Status |
|----|-----------|-------------|--------|--------|
| CR-001 | AI Pipeline | Live NVIDIA NIM reliability unverified for Round 3; 4/5 production requests fell back to rules-only | High | Investigating |
| CR-002 | Evaluation | Labels are agent-reviewed, not human-reviewed; 4 classification disagreements remain | High | Documented |
| CR-003 | Model Config | Current model: `nvidia/nemotron-3-ultra-550b-a55b` (550B). Nemotron 3 Lightning 30B identifier needs verification against NVIDIA NIM | High | Documented - current model confirmed |

## Major Correctness Problems

| ID | Component | Description | Impact | Status |
|----|-----------|-------------|--------|--------|
| MC-001 | facts.js | Budget validation: currency detection for INR/₹ may not correctly parse amounts | Medium | Needs verification |
| MC-002 | plan.js | Feasibility estimation uses uncalibrated heuristics; no market calibration | Medium | Documented |
| MC-003 | validator.js | Quote matching may fail on normalized whitespace/characters | Low | Needs testing |
| MC-004 | analyse.js | Cache invalidation uses generation counter; potential stale cache on rapid retries | Low | Review needed |
| MC-005 | scopeCreep.js | Feature detection is keyword-based; unusual phrasing can be missed | Medium | Documented limitation |

## Unfinished Functionality

| ID | Component | Description | Impact | Status |
|----|-----------|-------------|--------|--------|
| UF-001 | AI Pipeline | Live NVIDIA NIM reliability unverified for Round 3 | High | Investigating |
| UF-002 | Evaluation | Labels are agent-reviewed, not human-reviewed | Medium | Documented |
| UF-003 | Evaluation | Only 66 cases, need 100+ fresh independent cases | Medium | Planned |
| UF-004 | Feasibility | Estimation assumptions not commercially calibrated | Medium | Documented |
| UF-005 | Deployment | Preview deployment is SSO-gated | Low | Documented |

## Weak Technical Claims

| ID | Claim | Evidence Status | Action Needed |
|----|-------|-----------------|---------------|
| WC-001 | "AI-first intelligence" | Architecture exists but live AI unmeasured | Measure & document |
| WC-002 | "Nemotron 3 Lightning 30B" | Model identifier not verified | Verify exact API identifier |
| WC-003 | "95% refinement success" | Not measured, only 1/5 production success | Conduct bounded evaluation |
| WC-004 | "Commercial-grade estimates" | Heuristics only, no calibration | Add calibration disclaimer |

## Unnecessary Complexity

| ID | Component | Description | Recommendation |
|----|-----------|-------------|----------------|
| UC-001 | analyse.js caching | Generation-based cache with manual clearing | Simplify or document |
| UC-002 | plan.js settings | Many number() calls with validation | Consider schema validation |

## Poor User Experience

| ID | Area | Description | Severity |
|----|------|-------------|----------|
| UX-001 | Landing page | "Most tools fill in the blanks" tagline may not communicate value clearly | Medium |
| UX-002 | First use | No guided tour or onboarding | Medium |
| UX-003 | Error states | AI fallback notice could be more actionable | Low |

## Potential Demonstration Failures

| ID | Scenario | Risk | Mitigation |
|----|----------|------|------------|
| DF-001 | AI refinement fails during demo | High (4/5 fallbacks in production) | Demo with local analysis first, have backup |
| DF-002 | IndexedDB unavailable (private browsing) | Medium | Clear warning, export backup |
| DF-003 | SSO blocks preview deployment | Medium | Document blocker, use local demo |

## Unsupported Competitive Claims

| ID | Claim | Status |
|----|-------|--------|
| CC-001 | "Prevents expensive misunderstandings" | Needs evidence |
| CC-002 | "Superior to ChatGPT for requirements" | Needs comparative analysis |
| CC-003 | "Production-ready" | Preview SSO-gated, Round 2 on main |

## Classification Disagreements (from evaluation)

| Case | Decision | Expected | Actual | Status |
|------|----------|----------|--------|--------|
| R3-020 | budget | confirmed ($500) | unclear | Investigating |
| R3-023 | budget | unclear (competing) | confirmed | Investigating |
| R3-026 | budget | unclear (alternatives) | confirmed | Investigating |
| R3-050 | style | unclear (undecided themes) | confirmed | Investigating |

---

## Bug Resolution Tracking

| Bug ID | Fixed | Commit | Verification |
|--------|-------|--------|--------------|
| *None yet* | | | |

---

*Last updated: 2026-12-15 — Phase 1 audit in progress*