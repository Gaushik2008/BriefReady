# External blockers and limitations

| ID | Blocker | Impact | Workaround / next step | State |
|---|---|---|---|---|
| BR-X001 | Vercel preview deployment redirects to SSO | Cannot interactively review the preview URL; production deployment was verified independently | Use GitHub CI, Vercel deployment status and public production smoke as separate evidence | Open |
| BR-X002 | No NVIDIA/Vercel dashboard access for provider diagnostics | Cannot inspect credential configuration or provider-side failure details | Preserve local fallback; review configuration and provider telemetry using authorized dashboard access without reading request bodies | Open |
| BR-X003 | Local WebKit runtime unavailable on this host | Cannot run WebKit interactively on this workstation | GitHub CI installed WebKit and passed the full Playwright workflow; local host dependencies remain unavailable | Limited |
| BR-X004 | No field performance or usability study | Lab metrics cannot demonstrate real-user performance or product fit | Report lab metrics only; collect real-user evidence separately | Open |
| BR-X005 | Production AI refinement was unavailable on 3 of 5 post-deploy synthetic checks | Live AI behavior is intermittent; deterministic fallback worked, but AI refinement is not consistently production-verified | Review provider configuration through authorized dashboard without accessing client request bodies; maintain fallback | Open |
| BR-X006 | WebKit runtime cannot launch without host system libraries | Local WebKit unavailable | Remote CI covered WebKit successfully; no additional local install required for acceptance | Limited |

Do not store credentials, prompt secrets, or confidential client text here.
