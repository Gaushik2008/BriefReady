# External blockers and limitations

| ID | Blocker | Impact | Workaround / next step | State |
|---|---|---|---|---|
| BR-X001 | Vercel preview deployment redirects to SSO | Cannot interactively verify that preview without authorized browser session | Keep CI/build result distinct from preview workflow verification; request preview access only if needed at final release | Open |
| BR-X002 | No verified NVIDIA NIM credentials/provider run recorded | Live model behavior on current release branch is not established | Test deterministic pipeline and mocked API contract; never claim production AI verified | Open |
| BR-X003 | Local WebKit runtime unavailable on this host | Cross-browser coverage lacks WebKit | Keep Chromium/Firefox coverage and report this limit | Open |
| BR-X004 | No field performance or usability study | Lighthouse cannot demonstrate real-user performance or product fit | Report lab metrics only | Open |
| BR-X005 | Production AI refinement was unavailable on 2 of 5 synthetic checks | Live AI behavior is intermittent; deterministic fallback worked, but model feature is not fully production-verified | Review Vercel/provider configuration through authorized dashboard without accessing user request logs; keep fallback and report evidence | Open |
| BR-X006 | WebKit runtime cannot launch without host system libraries | No WebKit browser coverage | Chromium and Firefox pass; install OS dependencies only if authorized/available on this host | Open |

Do not store credentials, prompt secrets, or confidential client text here.
