# Research Project Markdown Template — v0.2.22（後續候選，未發布）

跨 AI 代理人的通用研究、知識管理及專案記憶框架。GitHub 保存通用空白模板，Google Drive（GD）保存各實際專案的權威 Markdown 記憶。可用於任何研究標的，不限旅遊、採購、技術、政策或長期學習。

## 一句話啟動
首次：「我想研究〔標的〕，請依 https://github.com/hun186/research-project-md-template 進行研究與記憶持久化。我的 Google Drive 資料夾：〔GD URL〕。」
接續：「請依 https://github.com/hun186/research-project-md-template 接續研究專案：〔GD URL〕，幫我〔本輪目標〕。」
同一已定位對話可說「繼續」。陌生代理人須實際讀取 [START.md](template/START.md) 與 [AGENTS.md](template/AGENTS.md)，不要猜測框架內容。

## 快速操作入口
[快速使用指南](QUICKSTART.md)：首次建立、接續、成果狀態與受控合併提詞。[隔離實機驗收紀錄](service/ACCEPTANCE_RECORD.md) 為空白範本。

## 架構
- [START.md](template/START.md)：自然語言入口與模式選擇。
- [AGENTS.md](template/AGENTS.md)：唯一中央工作契約；按需讀取、分支提交與受控合併。
- [BOOTSTRAP.md](template/BOOTSTRAP.md)：GD 初始化、接續、升級。
- [DOMAIN.md](template/DOMAIN.md)：動態領域結構與研究方法。
- [SYNC.md](template/SYNC.md)：持久化、驗證及失敗恢復。
- [VALIDATION.md](template/VALIDATION.md)：手動／代理人驗收計畫。
- [context/](template/context/)：通用核心與動態 domain/、archive/。
- CHATGPT.md、CLAUDE.md、GEMINI.md、.github/copilot-instructions.md 為薄入口；Codex 或其他代理人使用 AGENTS.md。無須維護廠商專屬記憶。
- [examples/](examples/)：虛構情境的領域結構示例。

## 能力與界線
需具備 GitHub 讀取、GD 定位與讀寫能力；僅可讀則 READ_ONLY，提供可匯入差異，不假稱同步。CLI 若使用本機鏡像，GD 仍是權威來源。Markdown 不會自行執行、取得權限、排程或監控。任何外部交易、發送、分享、改權限均須獨立明確授權。公開 GitHub 只存空白模板及虛構示例；私人研究資料不得回傳 GitHub。既有共享 GD 根不放私密記憶或私人入口。

## 來源與版本
衍生自 [travel-project-md-template](https://github.com/hun186/travel-project-md-template) v0.2.1；保持原旅遊專案獨立，不自動遷移。初版 v0.1.0 / schema 1；框架為操作規範，跨廠商實機驗收另行記錄。

## Memory Branch & Auto-Merge（Level 2）
[BRANCH.md](template/BRANCH.md) / [MERGE.md](template/MERGE.md) / [SYNC.md](template/SYNC.md)：多代理人並行提交不可變差異，不直接寫 context/。預設 SUBMIT_ONLY；只有確認唯一合併者才條件式合併，否則保留待合併 MR。分支保存與 Main 合併分開回報；不需每輪提醒。純 Markdown 不提供強制排他。[MIGRATION.md](template/MIGRATION.md) 指引既有 GD 安裝遷移與選擇性更新，需停止舊寫者；GitHub 發版不會自動更新 GD。自然語意入口為安裝、更新、檢查、回復，詳見 [QUICKSTART](QUICKSTART.md)；舊口令仍相容。[SERVICE.md](template/SERVICE.md) 為選配 Level 3 原型，尚未部署。

## Sandbox regression
Run `node tests/branch_protocol_sandbox.cjs` and `node tests/multifile_protocol_sandbox.cjs`. Results and limitations: [tests/README.md](tests/README.md), [tests/MULTIFILE.md](tests/MULTIFILE.md). Patch 0.2.1: per-file recovery, stable snapshot and bundle-scoped IDs. Existing GD requires controlled migration/reload; do not silently override installed rules.

## Pending MR management (0.2.2)
[QUEUE.md](template/QUEUE.md) specifies bounded discovery, provisional handoff and complete merge census; [ARCHIVE.md](template/ARCHIVE.md) specifies non-destructive logical archive. Run `node tests/pending_queue_sandbox.cjs`; [sandbox results](tests/QUEUE.md). No background scheduler, no live GD migration by repository update.

## Optional Level 3 prototype (0.2.3)
[service/README.md](service/README.md): approved-plan execution, Apps Script adapter, lock/journal/readback/receipt. Owner-only manual entry, no automatic MR approval or deployment. Default SUBMIT_ONLY unchanged. Run `node tests/service_core_sandbox.cjs`; [sandbox report](tests/SERVICE.md). Actual GD ACL/lock/runtime validation required before enabling.

## Structured merge proposals (0.2.4)
[Planner](service/PLANNER.md): restricted deterministic table-row proposal, explicit owner approval digest, no automatic semantic approval. Run `node tests/planner_sandbox.cjs`. Default SUBMIT_ONLY unchanged.

## Structured integration (0.2.5)
Locked fresh-input preflight and end-to-end sandbox: `node tests/integration_sandbox.cjs`. [Integration results](tests/INTEGRATION.md). Default SUBMIT_ONLY unchanged; no deployment.

## Optional catalog scanner (0.2.6)
[Read-only GD catalog prototype](service/CATALOG.md), `node tests/catalog_sandbox.cjs`. Default disabled; legacy formats fail closed. No actual GD deployment.

## Optional bounded batch (0.2.7)
[Batch controller](service/BATCH.md), `node tests/batch_sandbox.cjs`. Read-only preview and individually approved execution; no automatic approval or deployment. Default disabled.

## Optional advisory semantic review (0.2.8)
[Review contract](service/REVIEW.md), `node tests/review_sandbox.cjs`. Cross-provider manual review packet, deterministic risk and strict response validation; no model API, automatic approval or deployment. Default disabled.

## Optional conditional evidence append (0.2.9)
[Policy gate](service/AUTO_MERGE.md), `node tests/auto_merge_sandbox.cjs`. Explicit owner policy and per-MR attestation, no unattended batch or deployment. Default disabled.

## Optional API reviewer adapters (0.2.10)
[Provider contract](service/PROVIDER.md), `node tests/provider_sandbox.cjs`. Fixed OpenAI/Anthropic/Gemini endpoints and explicit per-packet consent; no live calls, approval or deployment. Default disabled.

## Integrated review batch prototype (0.2.11)
[Smart batch](service/SMART_BATCH.md), `node tests/smart_batch_sandbox.cjs`. Durable review slots, bounded calls and conditional merge with trusted attestation. Disabled, no deployment.

## Release readiness (0.2.12)
[Release gates](service/RELEASE_GATE.md), scoped security fixes and `node tests/security_sandbox.cjs`. Level 3 is not production-ready; default SUBMIT_ONLY remains.

## Offline deployment preparation (0.2.13)
[Installation and preflight](service/DEPLOYMENT.md). Default SUBMIT_ONLY, no automatic activation.

## Offline format migration preview (0.2.14)
[Restricted migration](service/MIGRATION_FORMAT.md), no live GD writes or service activation.

## Restricted migration adapter (0.2.15)
[Migration adapter and rule preview](service/MIGRATION_ADAPTER.md). No live writes or version upgrade execution.

## Restricted rule upgrade transaction (0.2.16)
[Rule upgrade](service/RULE_UPGRADE.md), sandbox only. No live GD or activation.

## Template manifest and workspace census (0.2.17)
[Workspace upgrade prototype](service/WORKSPACE_UPGRADE.md). Offline committed manifest and bounded simulated census; no live GD upgrade.

## Release candidate and acceptance (0.2.18)
[Acceptance checklist](service/ACCEPTANCE.md) — documented no-deployment mode, sandbox-tested optional service, live tests NOT_RUN. No production activation. Existing project version remains pinned.

## Feature freeze (0.2.19)
[Delivery boundary](DELIVERY.md): ordinary no-deployment workflow separated from optional sandbox service. Restricted owner-reconciled legacy merged history may be preserved as guards; no live migration or activation.

## Research AARM — v0.2.20 候選（參考 AARM v1.0.0）
基準：[AARM v1.0.0](https://github.com/hun186/ai-project-md-template/releases/tag/v1.0.0)，固定 commit `7962d0b099e00fa29cb7b9a5f11273fed5d28c03`；參考其 CORE、Framework Activity Log、Resource Management 及驗收分層，針對 [#12](https://github.com/hun186/research-project-md-template/issues/12) 的記憶脫節與交付核對補強。Research AARM 為本專案研究框架的稱呼，原 AARM 僅作唯讀設計參考；兩者各自版本化，不依賴 AARM 執行期、不要求 Git 作為實際研究記憶。
新功能：Context Gate、交付/上下文/合併分開核對、可復原交接、選配私有活動 Log 與唯讀效益分析、選配三層資源設定及有界研究協作規範。原 template 檔案路徑與研究 schema 不變；現有 workspace 仍須依原升級預覽、驗收及核准處理。既有 v0.2.19 凍結版保持有效；候選不是正式安裝來源。沙箱與真實 GD/跨平台驗收分開；Level 3 不啟用。詳細範圍及驗收見 [適配紀錄](docs/AARM_V1_ADAPTATION.md) 與 [獨立驗收矩陣](docs/RESEARCH_ACCEPTANCE.md)、[驗收操作手冊](docs/RESEARCH_ACCEPTANCE_RUNBOOK.md)。


## v0.2.21 後續候選（RA-09/11）
參考 AARM v1.1.4 的最少介入及事件驅動保存，只精簡一般研究接續與既有分支差異的決策，不啟用專項驗收工具、不改 schema 或新增必讀檔。原 v0.2.20 #13 與離線工具 #15 皆保留固定來源及歷史證據；正式安裝及升級仍依既有核准與驗收。適配紀錄見 docs/AARM_V1_ADAPTATION.md；實際代理人行為與 Google Drive 尚待適用獨立實測。

## v0.2.22 升級候選（參考最新版 AARM v1.1.6）
基準：[AARM v1.1.6](https://github.com/hun186/ai-project-md-template)（`43c804e`，整合 AG-035／AG-036）與 C 方向中央發布治理（`df867fa`），疊加於凍結的 v0.2.21（`a45aee1e9b71e27fabb68d99604277dae940c2c8`）。新增單一 AI 平台自主完備性、共用四階段啟動順序、Web／Connector 顯式入口與原生冷啟動分離、短指令「繼續／繼續研究」批次對帳與離線交接、跨會話累計資源 checkpoint、取證先於批次與跨斷言單會話計次、EVCG 效益口徑及版本通道紀律。保留全部 39 個安裝路徑、`schema_version: 1`、`SUBMIT_ONLY` 及 Level 3 停用狀態。詳見 [適配紀錄](docs/AARM_V1_ADAPTATION.md)、[中央發布治理（C 方向）](docs/CENTRAL_RELEASE_GOVERNANCE.md) 與 [獨立驗收矩陣](docs/RESEARCH_ACCEPTANCE.md)。

