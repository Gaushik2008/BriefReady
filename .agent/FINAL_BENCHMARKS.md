# FINAL_BENCHMARKS.md — Operation Top 3 Benchmarks

## Current Baseline (2026-12-15)

### Laboratory Performance (Lighthouse, Chrome Headless, Mobile)
| Metric | Value | Target | Status |
|--------|-------|--------|--------|
| Performance | 100 | 100 | ✅ |
| Accessibility | 100 | 100 | ✅ |
| Best Practices | 100 | 100 | ✅ |
| SEO | 100 | 100 | ✅ |
| LCP | 1.506s | <2.5s | ✅ |
| CLS | 0 | <0.1 | ✅ |
| TBT | TBD | <200ms | ⬜ |
| SI | TBD | <3.4s | ⬜ |

### Bundle Sizes (Production Build)
| Asset | Size | Gzip | Target |
|-------|------|------|--------|
| index.html | 1.36 kB | 0.63 kB | - |
| index-*.css | 22.01 kB | 4.99 kB | <10 kB gzip |
| index-*.js | 297.52 kB | 96.65 kB | <150 kB gzip |

### Local Engine Performance (Node Microbenchmarks, 500 iterations)
| Operation | Median | P95 | Target |
|-----------|--------|-----|--------|
| analyseFast (quick read) | 0.19 ms | TBD | <1 ms |
| 7 strength assessments | 0.006 ms | TBD | <0.1 ms |
| Scenario calculation | 0.65 ms | TBD | <5 ms |
| Comparison fields | 0.31 ms | TBD | <1 ms |
| Backup parsing (50 snapshots) | 14 ms | TBD | <50 ms |
| IndexedDB save click | 81 ms | TBD | <200 ms |

### Evaluation Performance
| Metric | Dev (50 cases) | Held-out (16 cases) |
|--------|----------------|---------------------|
| Median wall time | 0.222 ms | 0.184 ms |
| Classification agreement | 73/76 | 19/20 |
| Confirmed precision | 21/21 | 10/10 |
| Unsupported confirmations | 0/21 | 0/10 |
| Missing recall | 39/39 | 7/7 |
| Numeric anchor | 21/21 | 7/7 |
| Conflict checks | 5/5 | 1/1 |

---

## Target Benchmarks (Final Round)

### AI Inference (Nemotron 3 Lightning 30B via NVIDIA NIM)
| Metric | Target | Measurement Method |
|--------|--------|-------------------|
| Time to First Token | <500ms | Live measurement |
| End-to-End Latency (median) | <3s | Live measurement |
| End-to-End Latency (P95) | <5s | Live measurement |
| Valid JSON Rate | >99% | 100+ requests |
| Successful Refinement Rate | >95% | 100+ requests |
| Classification Agreement | >90% | Fresh 100-case eval |
| Evidence Validity | >95% | Fresh 100-case eval |
| Unsupported Confirmations | <2% | Fresh 100-case eval |
| Numerical Correctness | 100% | Fresh 100-case eval |
| Timeout Frequency | <1% | Live measurement |
| Rate-Limit Frequency | <1% | Live measurement |

### Feasibility Engine
| Metric | Target |
|--------|--------|
| Calculation Transparency | 100% (all steps documented) |
| Reproducibility | Identical results across runs |
| Scenario Isolation | No mutation of confirmed requirements |
| Currency Handling | No silent conversion |
| Edge Case Handling | All documented cases covered |

### Adversarial Coverage
| Category | Cases | Status |
|----------|-------|--------|
| Empty/short/max input | TBD | ⬜ |
| Unicode/malformed | TBD | ⬜ |
| Multi-currency/conflicts | TBD | ⬜ |
| Prompt injection | TBD | ⬜ |
| Negation/conditional | TBD | ⬜ |
| Network/timeout/offline | TBD | ⬜ |
| Storage corruption | TBD | ⬜ |
| Large histories | TBD | ⬜ |
| Dependency cycles | TBD | ⬜ |

---

## Benchmark Tracking

| Date | LCP | CLS | JS Bundle | CSS Bundle | Eval Agreement | AI Success Rate |
|------|-----|-----|-----------|------------|----------------|-----------------|
| 2026-12-15 | 1.506s | 0 | 96.65 kB | 4.99 kB | 92/96 | TBD |

*Update after each phase with measurements*