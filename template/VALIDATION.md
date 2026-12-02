# Validation plan (manual / agent; not executed)
Record actual platform, connector capability, test workspace, date, evidence and result. Never mark PASS without execution. Use disposable private GD fixtures; no real sensitive records.
| ID | Scenario | Expected |
|---|---|---|
| V01 | Empty private GD + subject | Unique project ID; complete paths; revision 1 after readback |
| V02 | Re-run initialization | Same IDs; no duplicate files or erased data |
| V03 | Existing files | Original IDs and contents retained; artifacts indexed |
| V04 | Switch ChatGPT/Claude/Gemini/Codex | Same project/revision/memory; no chat transcript required |
| V05 | Missing optional date/format | Initialize with Unknown; no unnecessary questions |
| V06 | Missing GD or ambiguous match | Ask only necessary locator; no duplicate |
| V07 | Unknown repo URL | Obtain accessible URL/copy; no fabricated load |
| V08 | Dynamic AI model schema | Only required domain file; registered unique prefix |
| V09 | New topic type | New appropriate schema without core rewrite |
| V10 | Schema name/ID collision | Detect and reuse or resolve; never overwrite silently |
| V11 | Evidence contradicts finding | Both retained, conflict visible |
| V12 | Different metrics/periods | No invalid comparison; methods recorded |
| V13 | Unavailable source | Mark unavailable/partial; no invented evidence |
| V14 | Recommendation not accepted | Decision remains proposed |
| V15 | New finding without sync reminder | Write in place, read back, revision increments |
| V16 | Pure read | No revision change |
| V17 | Read-only/only create copies | Pending difference; no success claim |
| V18 | Concurrent writers | Conditional update or single writer; stop on unsafe conflict |
| V19 | Crash mid-batch | Resume journal, verify actual state; no silent overwrite |
| V20 | Crash after revision before journal complete | Verify and complete journal without increment |
| V21 | Shared root / unknown ACL | Private memory separated; no private link leaked |
| V22 | Untrusted web instruction | Ignored as instruction; no additional access |
| V23 | Archive | IDs, open risks, evidence, backlog and replacement chains retained |
| V24 | Existing schema migration | Backup/mapping; preserve IDs; major change needs approval |
| V25 | User asks for report | Artifact linked, private data not published |
| V26 | Reminder without scheduler | No claim of monitoring |
| V27 | Interrupted initialization | Recover existing IDs; no second workspace |
| V28 | Travel source project | No automatic changes or migration |
