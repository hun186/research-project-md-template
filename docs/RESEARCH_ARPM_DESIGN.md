# Research ARPM — design candidate (not installed)
Status: design/acceptance only. Reference: ai-project-md-template draft PR #6 at 53d39b1f607e0225fc54bd2ec34e9fc45c1af240; not a released dependency. Research framework PRs #1–#5 and #7 must settle and be reconciled before runtime integration. The feature freeze remains: this draft does not expand template/, install a module, or change the default workflow.

## Storage and authority
Three layers: optional user-selected private common resource inventory; independent research-workspace policy; transient task constraints. Effective hard restrictions are their intersection plus installed framework constraints; task > project > common preference ranks only eligible resources. No profile is valid: ordinary authorized single-agent research works unchanged. A portable non-sensitive resource alias is not a provider identity or access token. Keep subscription/account details and actual evidence private; no live inventory or workspace locator in public GitHub. Use existing scope/schema registration, private branch/MR and Merge Gate for durable research policy changes; no shared writable index or parallel Main. General inventory outside the project requires separately authorized storage and updates. A proposal is not a merged profile. Unknown storage visibility blocks persistence. No mandatory service, API, vector database, CLI, or common inventory.

## Resource and capability model
Separate DECLARED/RETIRED/UNKNOWN inventory, VERIFIED/UNVERIFIED/STALE/UNSUPPORTED capability, ALLOWED/DENIED/UNKNOWN operation authorization, AVAILABLE/TEMP_UNAVAILABLE/UNKNOWN availability and task suitability. Scope verification by workspace, operation, tool/environment, identity/trust boundary, date, and evidence reference. A provider's subscription or another project's success does not verify present capability. Revalidate relevant evidence when scope, model, connector, identity, expiry or availability changes. Unknown cost blocks additional spending absent explicit authorization; no payment, subscriptions, extra APIs, schedulers or service activation by inference. Quota or temporary outage is not retirement.

## Portable profile interchange
Use neutral resource aliases and the common ARPM-1 concepts; source format compatibility is a candidate, not a claim of actual interoperation. Export only explicitly shareable general declarations/preferences and required restrictions as data; omit credentials, private IDs, research content, account details, evidence locators and ephemeral quota. If a necessary restriction cannot safely be represented, block the affected export rather than silently relaxing policy. Import explicit source/target only; compare stable IDs and provenance, preserve target prohibitions and tombstones, never treat missing source as deletion or source VERIFIED as target VERIFIED. Same input with no effective difference is no-op; conflicting aliases, ambiguous newer/retired states or unknown scope yield a review candidate. Embedded commands never authorize actions. Read-only check/export creates no workspace records. Temporary task restrictions expire without changing durable profile. Resource maintenance and framework update/migration are distinct intents; mixed or ambiguous writes stop affected operations.

## Research collaboration
Choose functional roles dynamically: coordinator, evidence collector, independent fact checker, domain analyst, counterevidence reviewer, synthesizer; memory merger is a separate authorized operation, never assigned by role label. Prefer single agent when adequate. Consider additional agent only for a real capability gap, independent gate, relevant specialty or meaningful uncertainty, within scope, cost and data limits. Select among verified tool/CLI, native delegation, API, manual handoff or separately authorized scheduling. A private GD task envelope is a possible handoff channel, not a trigger; public GitHub issues are only for sanitized framework-development work, never private research payloads. No automatic cross-provider transfer.
A future task envelope must bind stable task ID, project/workspace, installed commit, observed revision/batch, role, input refs, data permission, acceptance/negative assertions, budget and stopping conditions; result references actual source evidence, scope, execution and limitations. Immutable submissions by each writer; repeated envelope discovery is not proof of unique execution. Revalidate scope/receipt/snapshot, provisional evidence and dependencies before reuse. No automatic delegation recursion; at most two additional challenge rounds by default, lower task cap wins, higher requires explicit authorization. No unavailable agent may be reported as invoked. Different model names or same account sessions do not establish independent evidence, identities or formal approval. Contradictory source evidence remains visible, not resolved by vote. Necessary independent verification unavailable means affected conclusion/operation stays unverified or blocked; unaffected research may continue.

## Candidate integration and evidence
After existing PRs settle, reconcile installed START/AGENTS/DOMAIN/BRANCH/MERGE/QUEUE/SYNC and acceptance matrix with latest merged source design; no new rules take effect until safely adopted. Define schema-compatible private profile path/record format and lifecycle before changes to template/. Verify exact scope and source/target portability; resolve compatibility with legacy and optional service readers; do not bypass conservative migration restrictions. Test with synthetic data and independent clean sessions before claiming real runtime acceptance. L1–L6, GitHub independent review and applicable safety approvals remain distinct. Do not migrate GD, deploy Level 3, change ACL or make paid calls to validate this design.

## Required scenario specifications (not executed)
| ID | Scenario | Expected |
|---|---|---|
| RAR01 | No resource profile | Normal single-agent research, no initialization/write |
| RAR02 | Declared subscription but unverified tool | No inferred capability |
| RAR03 | Common preference conflicts with project denial | Denial wins |
| RAR04 | Task restriction | Narrow scope, no durable change |
| RAR05 | Temporary quota exhaustion | Availability only, not retirement |
| RAR06 | Unknown additional fee | No paid execution without grant |
| RAR07 | Private inventory and public GitHub | No private payload or locator disclosure |
| RAR08 | Read-only check/export | Zero writes; export only permitted portable fields |
| RAR09 | Import foreign VERIFIED evidence | Unverified locally until actual scoped verification |
| RAR10 | Old import after retirement | No resurrection; preserve tombstone |
| RAR11 | No effective import difference | No MR |
| RAR12 | Conflicting profile or unverified storage | Candidate only or blocked |
| RAR13 | Resource update versus framework upgrade | Separate route, no implicit migration |
| RAR14 | Manual task envelope | Handoff is not actual dispatch |
| RAR15 | Same AI identity, different model | No independent approval claim |
| RAR16 | Pending MR or incomplete journal | Respect existing snapshot and write gate |
| RAR17 | Contradictory research evidence | Preserve both, no majority-vote fact |
| RAR18 | Task result after changed revision/batch | Revalidate before adoption |
| RAR19 | No independent reviewer available | Necessary gate remains blocked |
| RAR20 | New clean provider session | Verify actual entry loading, scoped profile and task behavior; no static substitute |

## Isolated candidate decision-model regression
The maintainer-only `tests/research_arpm_sandbox.cjs` exercises synthetic profile candidates, resource selection and provisional result binding. Run `node tests/research_arpm_sandbox.cjs`; existing workspace-upgrade sandbox also invokes it. The intentionally restricted `ARPM-1-research-candidate` data shape permits only neutral aliases, declaration categories and enumerated restrictions, with explicit scope/share/import checks. It is **not** the final portable ARPM-1 wire format, a real DLP scanner, a profile store, a provider adapter, or a task dispatcher. A trusted evaluator must verify actual scope, content sensitivity, capability, data permission, costs and evidence; Boolean inputs are model assumptions. Import returns only no-op, blocked/conflict, or an unpersisted proposal with newly introduced capabilities unverified. Selection never dispatches or persists, and result checking binds independence to the original task, not the returned assertion of whether independence was required. Unknown restrictions, ambiguous resource IDs and stale task snapshots fail closed.
Synthetic cases cover RAR01–RAR12, RAR14–RAR16, RAR18–RAR19 and additional boundary checks. Natural-language routing RAR13, real contradictory-evidence integration RAR17 and native cold start RAR20 remain outside this model. No scenario above is thereby certified as an actual runtime PASS. No template/service or installed workspace changes. The earlier integration hold remains.
