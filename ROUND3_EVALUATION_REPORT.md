# Round 3 evaluation

Run `node scripts/eval3.mjs` from the repository root with Node, Git and tar. The runner extracts 52148e5 to a temporary directory and compares it with the current working tree in one process. Per-case predictions, quotes, conflicts, timings and checks are in [results](evaluation/round3-results.json).

The [66 synthetic cases](evaluation/round3-cases.json) have agent-reviewed labels. Human validation remains outstanding. Every fourth case was reserved before execution (50 development, 16 held out). Both splits are now public. Engineers inspected first-run errors during stabilization. Subsequent results on the original held-out cases are regression measurements and require fresh independent validation. Repeated patterns and small denominators limit generalization.

| Measure | Dev R2 | Dev R3 | Held out R2 | Held out R3 |
|---|---:|---:|---:|---:|
| Conflict agreement | 40/41 | 41/41 | 13/13 | 13/13 |
| Agreement | 70/76 | 75/76 | 16/20 | 19/20 |
| type | 12/14 | 14/14 | 3/4 | 4/4 |
| Literal evidence | 33/33 | 37/37 | 16/16 | 13/13 |
| Confirmed precision | 20/22 | 23/23 | 9/13 | 10/10 |
| Unsupported confirmations | 2/22 | 0/23 | 4/13 | 0/10 |
| Missing recall | 39/39 | 39/39 | 4/7 | 7/7 |
| budget | 18/20 | 19/20 | 3/5 | 4/5 |
| Numeric anchor | 21/21 | 21/21 | 7/7 | 7/7 |
| Conflict recall | 5/5 | 5/5 | 1/1 | 1/1 |
| Negation | 2/3 | 3/3 | — | — |
| deadline | 14/14 | 14/14 | 3/4 | 4/4 |
| scope | 8/8 | 8/8 | 2/2 | 2/2 |
| style | 7/7 | 7/7 | 2/2 | 2/2 |
| content | 6/6 | 6/6 | 2/2 | 2/2 |
| audience | 5/7 | 7/7 | 1/1 | 1/1 |
| Payment scope | 4/4 | 4/4 | 2/2 | 2/2 |
| Risk band | 5/5 | 5/5 | 1/1 | 1/1 |
| Median ms | 0.451 | 0.638 | 0.474 | 0.650 |

R3-001 type changed from missing to confirmed. R3-012 type changed from confirmed to missing. R3-027 budget changed from confirmed to unclear. R3-028 budget changed from confirmed to missing. R3-040 deadline changed from confirmed to missing. R3-053 audience changed from missing to unclear. R3-054 audience changed from missing to unclear. R3-065 type changed from missing to confirmed.

Counts show matching checks over eligible checks except unsupported confirmations, where lower is better. A dash means no eligible observations. Most cases score only the named category after the final turn. Six whole requests score all seven categories with omitted labels treated as missing and independent weighted risk bands. Payment cases score scope disposition separately. Pending conflicts retain the previous value. Conflict agreement includes negatives and recall covers labeled positives.

Literal evidence requires a contiguous quote in a source message. Precision requires both the confirmed label and the expected literal anchor. Unsupported counts are the complement, a conservative proxy that can penalize equivalent wording. Numeric checks require the entire digit-bearing anchor even for unclear labels and count omissions as failures. Negation checks score the specified classification or scope disposition.

Both runs use local analysis with identical inputs. Proposal cases supply synthetic model candidates directly to the labeller. No live AI availability or network latency was measured. Median local wall time includes extraction, reply processing and conflict checks, excludes imports and scoring, and varies with warmup and run order. Node v22.13.1. Differences warrant review before changing labels.
