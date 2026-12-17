# Judge Q&A

**What problem does BriefReady solve?** It turns client requests into evidence-linked requirements, flags what remains unclear or conflicting, and carries those decisions through feasibility and approval.

**How is it different from a chatbot wrapper?** The application has a structured requirement lifecycle, deterministic validation and scoring, contradiction handling, scenario simulation, and versioned approval documents. The model can propose interpretations; validated source evidence controls confirmed requirements.

**What happens when inference is unavailable?** The deterministic fallback can still analyze supported patterns. The interface identifies fallback mode; it is not counted as live AI success.

**How accurate is it?** On the frozen synthetic offline benchmark, the current candidate measured 99.07% assertion accuracy and 95.5% fully passing requests. The synthetic labels include known disagreements and are not an independent human-reviewed holdout. No live AI benchmark was run.

**What are the limitations?** Unusual wording can be missed, the test benchmark needs independent human adjudication, request-level target remains unmet, one Round 3 check remains, and browser/provider coverage is incomplete as detailed in `FINAL_VERIFICATION.md`.
