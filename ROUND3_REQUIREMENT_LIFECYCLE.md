# Local projects and revision history

## Save and recover

After analysis, open Projects, enter a name and choose Save project. Save version before leaving the browser. Resume opens a stored workspace. Rename changes the library label. Duplicate creates a separate record. Archive hides Resume until Unarchive. Confirming Delete removes the stored record. Keep private backups before clearing site data or changing devices.

Export project captures saved history. Export workspace includes the working draft as a snapshot. Export through a selected version retains all preceding versions. Import project as a copy assigns a fresh identity and clears archive state. JSON backups contain readable client text, replies and approval names. Anyone with access to this browser profile or a backup may see them.

## Three histories

- Evidence counts active changes per decision. Undo affects the working projection.
- Projects compares saved versions side by side, including decision evidence, source, brief, scope, conflicts, assumptions and answers. Restore appends a new draft with a restoration reference. Later versions remain available.
- Record approval adds a named internal checkpoint. Change review uses the latest approved version or the initial request when none exists. Restoring a draft does not revoke an approval. These records do not authenticate a signer.

[Change review](src/changes.js) uses the same current planning settings on both sides. Review assumption changes separately in history. Open and Follow-up questions remain active. Answered, Deferred and Irrelevant questions move out of the active list. Context participates in question identity, so a conflicting amount can prompt another question. Marking a question answered does not supply source evidence.

## Storage contract

[projects.js](src/projects.js) uses IndexedDB database briefready-projects, store projects. Database version 1 and JSON schema 2 are independent. A schema 1 dated workspace migrates to a single unapproved snapshot. Schema 2 keeps ordered versions with timestamp, approval metadata, optional restoration reference and state containing result, loop, items, settings and answers.

The parser checks the 10 MiB limit, nested structure, decision rows and version ordering. Validation cannot prove the truth of imported content. A write transaction compares revision tokens to detect another tab's edits. Save a copy before refreshing a stale workspace. If storage fails, export the working draft. Download unreadable records for recovery before removing site data.

[Migration and restoration tests](tests/projects.test.js) cover JSON round trips. Browser persistence requires a separate reload check in the [demo](ROUND3_DEMO_GUIDE.md).
