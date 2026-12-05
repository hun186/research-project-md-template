# MIGRATION — 既有 GD 工作區切換至分支協議 v1
GitHub 更新不等於 GD 已升級。舊版 session 可能仍直接寫 Main；新代理人遇舊安裝版本必須提示停止舊寫者，不得以舊規則繼續直接寫 Main。未能安全升級時，僅研究並輸出可匯入差異（或在已安全建立的分支區提交），不宣稱同步。
1. 使用者安排唯一初始化/遷移寫者並暫停所有舊 session、CLI、手動及其他 Main 寫者；無法確認則延後遷移。首次初始化也需一個協調者，避免重名工作區；Drive 不提供原子建立唯一名稱。
2. 盤點 project ID、revision、檔 ID、現有規範、舊 journal；先恢復未完成舊批次或停止，備份規範與必要記錄（私人）。不覆蓋資料、不改既有 ID、分享權限、訂房或研究結論。
3. 建立私人 branches/、merge-requests/、merge-history/、conflicts/；新增 BRANCH/MERGE/SYNC/SERVICE/MIGRATION、journal（已有則保留並安全遷移），更新 README 對應的安裝規範/入口及 project 欄位：memory_protocol=branch-v1，merge_mode=SUBMIT_ONLY，sync_state=CLEAN，last_batch_id=None（若有舊歷史保留），template version/commit；保留資料 schema 與 ID。檔案按 ID 原地更新、核對所有路徑；不可用同名副本。
4. 驗證一致性、入口不再直接寫 Main、分支資料夾與 ACL；更新 revision/時間及安裝版本一次並讀回。部分失敗保持明確未完成狀態；新舊代理人均不得在遷移中寫 Main。確認舊 session 重載新規範或停止；不能技術阻斷舊代理人時明示合作式風險。
5. 後續普通研究只提交分支。需要合併時按 MERGE 設定受控工作時段；不預設自動升權。既有旅遊/研究資料不因 GitHub 發版而自動搬移。

## 小版本補強
由唯一協調寫者安裝 QUEUE.md、ARCHIVE.md 及更新的 AGENTS/BRANCH/MERGE/VALIDATION、版本資訊；不重建工作區，不清除分支、回執、映射或既有檔案 ID。未確認舊 session 已停且新版已讀回，不啟動 Main 合併。不要自動搬移或刪除任何歷史。

## 選配格式遷移預覽
GitHub service/MIGRATION_FORMAT.md 提供離線 dry-run 與沙箱交易引擎；僅 branch-v1 SUBMIT_ONLY 已核實乾淨舊 journal 的空白 ID 占位列，禁止自行執行 GD 寫入或更改安裝版本。既有專案維持原資料，實機轉接與完整版本遷移仍待驗收。

選配 3C-3B：回復須獨立核准；版本規範預覽只允許已核實舊檔完全一致的 patch 升級，不自動寫入或切換版本。見 service/MIGRATION_ADAPTER.md，實際 GD 轉接及完整版本升級尚未驗收。

選配規範 patch 交易原型（service/RULE_UPGRADE.md）：完整固定規範清單、獨立升級及回復核准、所有原始研究資料守衛、最後切換版本。新增／移除／客製衝突阻擋；一般代理人不得呼叫，尚未提供實際 GD 寫入入口。

選配工作區盤點原型（service/WORKSPACE_UPGRADE.md）：使用固定 commit 的完整模板 manifest，遞迴唯讀盤點與資料守衛。未知歷史／非規範變更阻擋，不得由一般代理人執行實際遷移。

## 已採用框架的選擇性更新與等價性驗收（Level 2）
此流程是保全式相容性維護，不是首次初始化、不重做 legacy 遷移，也不改研究資料。僅在 START 判斷明確維護意圖時準備隔離候選；查詢型要求始終唯讀。先核對目標工作區、安裝來源與版本、固定已合併來源 commit、實際規範/自訂差異、Main revision/batch/journal、必要權限；若無適用變更，回報 NO_UPDATE_REQUIRED，零寫入（含版本及 provenance）。若基準或來源不明，停止切換。
能取得原始安裝版本時做來源舊版／已安裝客製版／正式新版三方比對；逐項列採用、保留、不適用、衝突及理由，不以版本較新覆蓋專案專屬規則。保留研究結論、證據、原始 ID、TMP 映射、分支、MR、衝突、回執、journal、權限、領域 schema、使用者決策與風險。候選僅使用本機或已授權私人隔離副本，不寫正式 Main；不得上傳私有資料至 GitHub。
風險分層：單純文件澄清可逐項 diff/引用/讀回與必要回歸；涉及指令優先序、強制載入、工作行為、資料/記憶格式、安全/合併權限、遷移或退役則高風險，必須完整適用六層驗收。任何正式 GD 規範寫入仍須另有有效排他安排及明確核准，不因 GitHub PR 合併取得授權。
| Gate | 必要證據 |
|---|---|
| L1 保全 | 全部適用規範、研究記憶及歷史 ID/引用盤點與原始位元組守衛；不以抽樣宣稱完整 |
| L2 語意 | 保留 MUST/MUST NOT、條件、權限、優先序、例外及安全回退；意圖變更須明列並核准 |
| L3 載入 | 比較實際入口、固定/按需載入及來源定位；不以檔名存在代替實際應用 |
| L4 行為 | 基準/候選同樣案例，核對提交、拒絕、衝突、恢復、無更新零寫入；隔離副本操作與可觀測產物 |
| L5 冷啟動 | 原平台及使用者指定必要平台全新獨立會話；只提供正常入口、固定候選與研究任務，不提示答案；人工手讀、模擬或舊對話不算通過 |
| L6 切換 | 必要 L1–L5 全部 PASS、可回復備份、目標 workspace/原版本/revision/batch/候選 commit 與內容摘要/驗收報告/操作範圍綁定人工核准；重新核對排他、基準及相容性後受控切換、讀回及 smoke；無未驗證退役 |
使用固定測試分母，記錄 PASS/FAIL/UNVERIFIED/BLOCKED/NOT_APPLICABLE（附理由）；必要缺項阻擋正式切換，不能用人工核准豁免實機證據。獨立會話不可用則保留候選 PREPARED_PENDING_RUNTIME。基準或候選變更須重新驗證與核准。既有未支援的歷史、規則 patch 或服務格式不能以本流程繞過既有保守遷移限制；回復、Level 3 啟用、ACL、資料外傳及刪除均獨立授權。報告分清 GitHub 版本發布、隔離候選、GD 正式安裝、實機驗收；沒有正式切換就不更新 installed version。
