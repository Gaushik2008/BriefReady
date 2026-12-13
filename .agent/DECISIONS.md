# Engineering decisions

| Decision | Rationale |
|---|---|
| Keep the current React/Vite/Vercel/NVIDIA NIM architecture | Existing integrations and deployment work; no reason for a rewrite. |
| Preserve local instant analysis and optional AI refinement from current main | Maintains rules-only usability, reduces unnecessary network requests and gives immediate feedback. |
| Keep source-evidence validation as the trust boundary | The model proposes; unsupported facts must not enter a confirmed brief. |
| Prefer exact source spans over fuzzy quote acceptance | Approximate matching can make evidence look verbatim; keep the release's typo/invented-quote regressions passing. |
| Keep current documented seven decision weights unless a reproducible formula defect is found | No real-user calibration data supports changing weights. |
| Keep client requests ephemeral | Product privacy requirement forbids adding persistence or accounts. |
| Treat production changes as a gated release | Run full checks and preview verification before deploy; no destructive Git operations or force push. |
| Keep all three Round 3 commitments out of scope | Mission explicitly reserves them for future development. |
