# Delivery boundary — feature freeze
Default research workflow (Level 1/2): portable Markdown contract; no Apps Script, Node, API key or mandatory service upgrade. Use repository URL + private GD entry + research objective; same identified conversation can say 繼續研究. Actual connector capability and safe private writes must be checked; branch submission is not Main merge. No auto-appointed merger. Existing installation stays pinned. Documented workflow and simulated regression, not a live multi-platform certification.
Optional Level 3: sandbox candidate only; disabled config, no endpoint/trigger/deployment. Offline package and preflight available; owner-only isolated validation per service/ACCEPTANCE.md. No unattended authority, external API opt-in and trusted evidence required. Migration engines are offline/sandbox; real GD write adapter not shipped. Closed merged history compatibility is owner-attested read-only, not automatic parser. No-op/conflict/superseded/unknown history blocked. No actual production readiness.
| Scope | Evidence | Status |
|---|---|---|
| Level 2 instructions and branch protocol | repository files and sandbox CI | candidate for ordinary cooperative use |
| Level 3 code, offline packages and simulated transactions | sandbox CI | optional prototype |
| Real GD access, independent identities, lock, quotas | acceptance report | NOT_RUN |
| Actual provider endpoints and semantic quality | separate opt-in acceptance | NOT_RUN |
| Real migration and rollback | live adapter and isolated validation | BLOCKED |
| Cross-platform real resume | independent platform reports | NOT_RUN |
Freeze feature expansion; only correctness, compatibility, security and acceptance fixes. Production activation requires separate owner approval and real evidence; never claim CI proves ACL. No actual GD touched.

使用入口：[QUICKSTART.md](QUICKSTART.md)、[ACCEPTANCE_RECORD.md](service/ACCEPTANCE_RECORD.md)。文件補正不變更 template/ 或服務程式，不要求既有 GD 升級。

## GitHub 框架開發與 GD 研究記憶交付分離
本節僅規範本 repository 的 GitHub PR、版本交付及開發交接，不屬於下游 template/，不替代已安裝 MERGE/SYNC Gate，也不授予任何 GD Main 寫權、服務啟用或資料外傳權。參考 ai-project-md-template 的分層獨立 Review（正式已合併規範），按研究框架風險適配；兩 repository 各自版本化，無執行期相依。
- 接續前核對 repo、main SHA、既有 PR/head、CI、Review、未解 Finding 與權限；同一工項不重做，無法查證則停止受影響操作。每個工項在隔離 branch 最小修改；記錄完整 diff、適用測試、可查回結果及限制。公開 PR、commit、log 僅保存通用規範與合成資料；不得包含私人 GD ID、研究資料、憑證、測試工作區 locator 或原始私人回執。私人實機證據保留在私人位置，公開報告只標範圍及結果。
- GitHub PR 建立、合併、發版、正式 GD 安裝／遷移、GD Memory MR 合併及服務啟用是不同授權。不得把其他 repo、GD 測試窗口、普通「繼續」或工具權限當成本 repo Auto-Merge 授權。合併前須重新查核最新 head/base、相依 PR、分支保護與授權；正式版本切換不自動更新既有 GD。
- 開發可使用 sandbox CI 驗證參考模型及相容性；不能以此聲稱實際 AI 冷啟動、GD 排他、ACL、實際遷移或外部服務驗收。適用實機案例獨立記錄，未執行／受阻明示。日常無需重複建立 GD 測試資料。

### Review 層級
| 層級 | 適用及要求 |
|---|---|
| Tier 1 | 優先使用目前可用的外部獨立 Review（如 Codex GitHub Bot）、必要人工或 CODEOWNERS Review，綁定最新 HEAD；仍執行中的 Review 不重複觸發，不跳過。 |
| Tier 2 | 僅一般低風險 PR，且外部 Review 確有不可用、未啟用或配額阻擋的可查證證據，並無更嚴格分支保護／專屬規則，才可採最新 HEAD 完整 Hosted CI 加獨立乾淨上下文對抗式子代理人 Review。保存限制、證據及 Finding 修正；標明備援非正式 Codex Review，建議啟用外部 Review Bot。沒有真正獨立會話能力則阻擋。 |
| Tier 3 | 修改持久化／合併／恢復／遷移協定、權限、指令載入、安全／交付閘門、資料格式或部署等高風險變更，不得用 Tier 2 備援合併；要求適用外部獨立審查、必要測試及專項人工核准。不得以拆分 PR 逃避。 |
### GitHub Merge Gate
| Gate | 證據 |
|---|---|
| Authorization | 本 repo 與指定操作的明確授權；高風險核准綁定 base/head、範圍與驗收報告；變動重驗。 |
| Scope / Privacy | 完整 diff 符合範圍、沒有私人研究內容、憑證、未授權外部副作用。 |
| Test / CI | 最新 HEAD 適用測試與全部必要 Hosted CI 成功；過期、略過或未知檢查不算通過。 |
| Review | 依上述層級核實獨立審查與所有阻擋 Finding 已修正；空清單、自我審查、舊 SHA 不算通過。 |
| Security | 核實適用安全檢查及必要安全審查；不自行放寬既有要求。 |
| Branch / Evidence | 核對 current base/head、相依 PR、分支保護、可合併性、實際 CI/Review 證據；合併使用 expected HEAD（支援時），查回實際 main SHA。 |
任一必要證據缺失／失敗：停於 REVIEW/BLOCKED，記錄原因；不 force-push、管理員繞過、停用檢查、自行核准或以一般合併授權取代高風險核准。即使 GitHub PR 完成交付，也不等於下游 L1–L6 安裝驗收或 Level 3 可啟用。

### 開發接續紀錄
以 GitHub 已存在的 PR/commit/CI/Review 作為框架開發權威事實；各 PR 說明記錄工項、base/head、適用測試、狀態、未驗證項及下一步。中斷後重新讀取實際 refs，不把聊天摘要或「上次通過」當作最新證據。尚未合併的候選不是正式版本；不得將研究工作區的 memory.md 當作本 repo 開發 backlog。使用者指定實機驗收時，僅使用獨立私人合成工作區並在報告區分 GitHub 開發、GD 驗收、實際研究及未完成的工作。
