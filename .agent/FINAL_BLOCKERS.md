# FINAL_BLOCKERS.md — Operation Top 3 Blockers

## Active Blockers

| ID | Description | Impact | Owner | Status | Resolution |
|----|-------------|--------|-------|--------|------------|
| BLK-001 | NVIDIA NIM credentials not configured on Vercel (NVIDIA_API_KEY, LLM_MODEL missing) | 4/5 production requests fall back to rules-only; AI refinement unavailable | - | Root cause identified | Configure env vars on Vercel with authorized NVIDIA NIM access |
| BLK-002 | Preview deployment is SSO-gated (HTTP 302 to Vercel SSO) | Cannot verify production deployment | - | Open | Document as known limitation |
| BLK-003 | Evaluation labels are agent-reviewed, not human-reviewed | Limits credibility of accuracy claims | - | Open | Create fresh independent dataset |
| BLK-004 | No real-user validation conducted | Product usability unproven | - | Planned | Prepare testing package |
| BLK-005 | Nemotron 3 Lightning 30B model identifier unverified | Cannot confirm model availability; current model is `nvidia/nemotron-3-ultra-550b-a55b` | - | Documented | Requires NVIDIA NIM access to verify Lightning 30B availability |
| BLK-006 | Main branch protected (52148e5) | Cannot merge without authorization | - | By design | Respect protection |

## Resolved Blockers

| ID | Description | Resolution | Date |
|----|-------------|------------|------|
| *None yet* | | | |

## External Dependencies Requiring Authorization

| Dependency | Required For | Authorization Needed |
|------------|--------------|---------------------|
| NVIDIA API Key | Live AI refinement, reliability testing | Vercel environment variable |
| NVIDIA NIM Access | Model availability verification | NVIDIA account/access |
| Vercel Preview Deployment | Production verification | Team SSO access |
| Human Reviewers | Ground truth evaluation | Recruitment/time |

## Internal Decisions Blocking Progress

| Decision | Blocking | Resolution Path |
|----------|----------|-----------------|
| Model selection (Lightning 30B vs alternatives) | Phase 2 optimization | Verify availability first |
| Evaluation dataset size (100+ vs 66) | Phase 5 evaluation | Generate fresh cases |
| Presentation format (PPTX vs web) | Phase 18 presentation | Use existing editable PPTX |

---

*Last updated: 2026-12-15 — Phase 1 audit in progress*