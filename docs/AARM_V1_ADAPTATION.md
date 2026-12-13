# Research AARM — candidate acceptance record (AARM v1.0.0 design reference)

Source: hun186/ai-project-md-template v1.0.0, commit 7962d0b099e00fa29cb7b9a5f11273fed5d28c03. Research baseline 384ea8275e244c8d34bcb3657549d614d5ad0586 (v0.2.19). Source release is published; its platform-specific acceptance limits remain. No claim that software-development tests certify Google Drive. Issue #12 describes observed missing context persistence, not an observed network outage.

| AARM design | Research adaptation | Candidate scope |
|---|---|---|
| CORE / BOOTSTRAP / RESUME | START actual installed contract, private locator, stable snapshot and fail-closed binding | Protocol + structured test |
| CHECKPOINT / DELIVERY | AGENTS and BRANCH independently verify artifact, sealed bundle/MR, Main and receipt | Protocol + structured test |
| FRAMEWORK_LOG | Opt-in private session batches, event/evidence separation, read-only diagnostic | Protocol + structured tests for non-destructive archive and monthly summaries; no live log |
| RESOURCE_MANAGEMENT | Single-agent default, bounded research, no guessed quota or automatic paid tools | Three-layer optional profile protocol + structured tests; no runtime enforcement |
| ADAPTIVE_COLLABORATION | Optional version-bound task packets, scoped cooperation, cumulative budget and independent evidence review; existing BRANCH/QUEUE/MERGE retained | Protocol + test-only structured model; no live dispatch |
| UPGRADE / ACCEPTANCE | Existing rule-only upgrade preview and exact-head Tier 3 gates | No path or schema changes; live upgrade/rollback NOT_RUN |

## Next gates
1. Candidate static/reference tests and full current-head Hosted CI. Read back actual diff; independent external Review and specific human approval per DELIVERY.md (Tier 3).
2. Independently reproduce #12 in private synthetic GD, with actual native/connector entry read, context failure after artifact upload, safe recovery without duplicate artifact/MR, stale snapshot, permission/timeout, clean handoff, and separate artifact/context/Main evidence. Test current installed candidate only in approved isolated workspace, not existing projects. Record per-platform coverage and limitations.
3. Verify actual rule upgrade/rollback, preservation of existing IDs, records, open/closed history and custom rules; do not infer supported migration from unchanged paths. Preserve v0.2.19 until release authorization. No Level 3 activation or change to travel/native AARM.
4. Next gate: execute the independent acceptance packet (docs/RESEARCH_ACCEPTANCE.md) after scoped approval; fix verified findings before release. Destructive log retention, automated dispatch/service integration and live configuration remain deferred pending scoped approval and platform acceptance. No scheduler or additional runtime dependency required.

Status: candidate specification + test-only structured model. Hosted CI, external review, independent platform/GD acceptance and release approval are not recorded as passed here. Keep #12 open until its applicable evidence and gates are satisfied.

## Phase 2 candidate
Historical phase 1 CI: [49081657445](https://github.com/hun186/research-project-md-template/actions/runs/49081657445) at 5e85e8538f42a1c29be9e1e397f7cf4ff23e7f60, success. This is not evidence for the new head.
Phase 2 specifies private immutable Log batches, verified copy-only archive, deduplicated monthly summaries, three-layer RARM-RESOURCE-1 settings and intent separation. Installed template paths/schema and service code remain unchanged; settings/logs remain outside workspace census and disabled/unconfigured by default. Automatic deletion, actual resource enforcement, external dispatch and live GD operations remain unimplemented/unverified. New test-only model tests/log_resource_contract.cjs; latest candidate CI and independent review must be checked separately. No Tier 3 approval inferred.

## Phase 3 candidate
Historical phase 2 Hosted CI: [49082628992](https://github.com/hun186/research-project-md-template/actions/runs/49082628992), success at 0383db30068f44b81bd414da2453de0f3e7ff33f. Not current-head evidence.
RARM-COLLAB-1 is an optional cooperative protocol, not an executable dispatcher. It adds single-agent selection, immutable task binding, scoped handoff, deduplication/recovery, conservative aggregate budget accounting, independent evidence review and existing branch delivery integration. No new installed paths, authoritative memory, service schema, paid call, scheduling, live GD write or AARM repository changes. No claims of atomic budget/claim enforcement, external independent review, or verified cross-agent execution. Actual runtime tests remain NOT_RUN; keep #12 open. Latest Hosted CI, external independent review and specific Tier 3 approval remain separate gates.

## Phase 4 candidate: convergence
Historical phase 3 Hosted CI: [49093289032](https://github.com/hun186/research-project-md-template/actions/runs/49093289032) at 8b31c2531f3a79088e3c80f2bca28befb69c8225, success, not evidence for current head.
Move optional protocols from mandatory AGENTS.md to the existing SERVICE.md, explicitly separate from Level 3, retain all installed paths, and unify browser/CLI entry guidance and intent aliases. The change reduces mandatory AGENTS text size; actual model tokens/latency and native auto-load are unmeasured. No new installed files or schema; use real old/new Git template contents to exercise existing offline rule upgrade/rollback engine with synthetic GD. See docs/RESEARCH_ACCEPTANCE.md for prospective gates and private evidence format. All independent platform/live operations remain NOT_RUN; no merge/release authority inferred.

## Phase 5 candidate: acceptance packet and feature freeze
Historical phase 4 Hosted CI: [49097046925](https://github.com/hun186/research-project-md-template/actions/runs/49097046925), success at c54287c47a54502b90d3a9b88c5f301cc94e65e2. Not current-head evidence. Corrected B22 group coverage omission and added executable inventory/reconciliation checks, private evidence contract and independent task/evaluator runbook. No installed template or service change. Candidate functionality frozen; only correctness, compatibility, security and acceptance fixes permitted per DELIVERY.md. All live platform/GD tests remain NOT_RUN, external review and scoped approval pending; #12 remains open. Never treat structural report validation as evidence certification.

## Phase 6 candidate: review preparation and correctness hardening
Historical phase 5 Hosted CI [49098260322](https://github.com/hun186/research-project-md-template/actions/runs/49098260322) at b3992c1ba59550d2c2d019be4b5b1b919159e315 succeeded; not new-head evidence. Author-side review found conflicting candidate adoption prerequisites versus independent fixture testing, vacuous all-excluded PASS in structural report summary, and potential PR merge-ref vs exact head ambiguity. Narrow TEST_ONLY exception requires direct scoped grant, independent verified pin/fixture and current scope; no production adoption or relaxed gates. Report modes are counted separately, all-excluded no longer in-scope PASS. CI explicitly checks out and verifies event head (main for push), not an implicit synthetic merge ref; base must still be rechecked before merge. No actual GD, external independent review or formal authorization asserted. Only correctness and acceptance fixes, no installed paths/service or schema change; #12 remains open.
