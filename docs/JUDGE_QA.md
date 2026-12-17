# Judge Q&A

**What problem does BriefReady solve?** It turns client requests into evidence-linked requirements, flags what remains unclear or conflicting, and carries those decisions through feasibility and approval.

**How is it different from a chatbot wrapper?** The application has a structured requirement lifecycle, deterministic validation and scoring, contradiction handling, scenario simulation, and versioned approval documents. The model can propose interpretations; validated source evidence controls confirmed requirements.

**What happens when inference is unavailable?** The deterministic fallback can still analyze supported patterns. The interface identifies fallback mode; it is not counted as live AI success.

**How accurate is it?** On the unchanged frozen synthetic offline benchmark, the current candidate measured 99.25% assertion accuracy and 96.6% fully passing requests. A separate agent-adjudicated result is 100%, but its labels are not independently human-reviewed. The development cycle 3 set measured 99.53% assertion and 99.05% request accuracy after inspection-driven fixes; it is not a holdout. No live AI benchmark was run.

**What are the limitations?** Unusual wording can be missed, the request-level target remains unmet, one Round 3 label conflict remains, a fresh independent holdout was not completed, live AI was unavailable, and WebKit host dependencies are missing. See `FINAL_VERIFICATION.md`.
