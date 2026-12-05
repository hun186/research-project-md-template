# SYNC — Main 合併者專用寫入與恢復
只有 MERGE.md Gate 授權的唯一合併者可執行；一般研究代理人只走 BRANCH.md。沒有可確認的排他安排即停止，不因 revision 或 lock 檔推定排他。Main 不是跨檔原子交易；讀者遇 IN_PROGRESS 不讀混合狀態。
1. 確認 Main、檔案 ID/版本、CLEAN、既有回執、bundle ID；有未完成 journal 先恢復。形成完整合併計畫（base/result revision、目標 ID、預期原值、預定新值、TMP 映射、回執內容、必要恢復資料），禁止秘密及未授權內容。
2. 在私人 context/sync-journal.md 記錄 pending batch 與上述計畫並讀回；將 project sync_state=IN_PROGRESS、last_batch_id 指向 batch 並讀回，再寫其他 Main。若任一步失敗不開始目標寫入。僅唯一合併者可改 journal。
3. 逐檔寫入、讀回核對 ID/內容及引用；更新 journal 進度。新增檔以唯一可驗證 ID、預期不存在及計畫識別，結果未知先查找，不盲重試。更新 memory/索引與 schema（如適用）；再核對全部目標。所有實質變更成功後 project revision=base+1（no-op 保持）、last_batch_id、last_updated、sync_state=CLEAN；讀回。
4. 依計畫建立/核對唯一回執，按 bundle ID 查重；回執確認後標 journal COMPLETED 並讀回。不完整則回報部分失敗；不得宣稱完整合併。未確認回執不刪分支。
## 中斷恢復
只有有效唯一合併者可恢復。若 journal pending 而 project 未標 IN_PROGRESS，先核對 Main 及原值，再決定繼續或安全取消；若已 IN_PROGRESS，按實際讀回比對 base/plan，已套用不重放，未套用可續，意外值停止保留衝突，不覆寫他人變更。若 project 已 CLEAN 且 last_batch_id 相符，驗證結果及補回執/完成 journal，不再遞增 revision。no-op 同樣記 batch ID；重試須冪等。若已 CLEAN 但 journal 未完成，不接受新合併直到恢復結束。不得自動回滾後續更新。若無排他或工具無法原地更新，保留分支及差異，回報待處理。

## 逐檔故障邊界補強
每次目標寫入前核對 project batch/revision/state、目標 ID 與預期 base/plan、已驗證目標是否仍相符；不一致停止。寫入結果未知（含 API 已成功但回應遺失）時先依原 ID 讀回，等於 plan 則補記進度，等於 base 才在權限及排他仍有效時重試，其他值停止。新增檔以計畫中預分配 ID（工具支援時）或唯一 request token 與父 folder ID 查找；沒有可靠唯一結果不得重試建立，同名不算證據。任何標記、回執寫入或讀回失敗均按實際狀態恢復；回執核對 bundle、project、result revision 與映射，衝突不得改寫。完成 journal 前再次核對 Main 與回執；未完成 journal 即使 Main CLEAN 亦禁止下一筆合併。讀者依 BRANCH 驗證快照。上述檢查不是強制 CAS/鎖，不能阻止不遵守協議的外部寫者。

## Service 模式
ENFORCED_SERVICE 時本文件的手動寫入步驟不可用；所有 Main 更新交單一服務，普通代理人不得改 journal/receipt。Service journal '# Service merge journal v1' 後為 JSON：IDLE/PENDING/COMPLETED；PENDING 含 approved plan，由服務恢復，不手動清除。部署與切換須停用其他寫者；未驗證仍 SUBMIT_ONLY。

## Level 2 歷史容量與可恢復性（不改資料 schema）
- Pending journal 只保存本批完整交易計畫、進度及必要回復資料，與前一已完成批次的不可變引用；禁止把上一份完整 journal、舊計畫、整份歷史或其遞迴 JSON 嵌入新 plan。前值／新值或可完整復原的逐檔差異及雜湊仍為必要，不為省容量省略。
- 接替已完成 journal 之前，唯一合併者須確認 Main CLEAN、journal COMPLETED、有效回執及全部歷史引用；在私人 merge-history/ 保存該已完成 journal 的原始完整 UTF-8 位元組（獨立 UUID 歷史檔，非合併回執），讀回並核對 Drive file ID、parent、MIME、SHA-256、project/workspace/batch 及唯一性。先確認原件存在且可查回，再以新 journal 取代 active 內容。無可靠原地更新、檔案讀回或唯一歷史引用時停止；不可盲目重試建立。歷史檔不可改寫、刪除、移動或公開；不是新授權或 receipt。
- 新 plan 只記上一完成 journal 歷史檔的 ID、SHA-256、batch/result revision、對應回執 ID 及其 SHA-256（初始無歷史須明示）。歷史檔可藉上一引用向前追溯；初始 legacy journal 可保留原始完整巢狀內容於第一份歷史檔，不要求轉換或截斷。不得使用同名檔、摘要或未核實引用替代完整歷史。完成回執仍按 bundle ID 完整巡檢；歷史摘要不是去重權威，舊 receipt 與映射永久保留。
- Active completed references 可只保留本批回執與前一歷史引用，但所有被省略的引用須已於核實歷史檔可達，且能按 batch/bundle ID 查回原始回執。所有需要依賴舊格式的工具及讀者未驗證相容前，保留現有格式或停止，不自行切換；跨批依賴仍需原始有效回執。新歷史檔型別須由巡檢器明確辨識，未知格式 fail closed，不誤當 MR/receipt，也不隱藏異常檔。
- 未完成交易不得歸檔、濃縮或被後批取代。中斷於歷史檔建立後、active journal 替換前，先依原 ID 與雜湊辨識已存在歷史檔及 active 狀態；未開始新批則 Main 保持不變；不刪除多餘歷史檔、不重放已完成交易。歷史檔遺失、重複或雜湊不符時停止、保留現況。重新讀回 active journal 及歷史引用成功後才開始本批 Main 寫入。
- 日常 RESUME 不預載歷史；只有回復、依賴查證或稽核時按 ID 取用。active 內容達 24 KiB 時提示容量檢查（非硬上限）；本批必要資料超過門檻仍須完整保存，不能截斷；如工具不足則保持待合併。既有安裝版本不因 GitHub 更新而自動採用此規範；須依 START/MIGRATION 核對安裝契約、備份、相容性及授權。選配 Level 3 JSON journal 格式與部署完全不變。

### 歷史檔建立結果未知時的恢復
歷史檔的邏輯唯一鍵為 project/workspace/batch，不能只依本輪新產生的 UUID。保留原始 journal 完整位元組；使用可辨識的歷史檔類型（completed-journal-history-v1）及可查回的作用域／批次識別，依實際工具支援的檔案 metadata 或可驗證的識別紀錄定位，檔名僅供候選搜尋。無可靠識別與完整巡檢能力不啟用新歷史格式。建立前確認既有完整清單及唯一性；若同批已存在唯一且原始內容、雜湊、父資料夾、型別、回執均核實一致的歷史檔，直接重用其實際 ID，即使新會話不知道先前建立回傳 ID。相同批次多個候選（即使位元組相同）或內容不符即停止，不選任一者或刪除原件。建立回應遺失且未找到候選，不等於建立失敗；只有可證明前一請求已終止且未成功、完整穩定巡檢無候選、排他及授權仍有效時才能重新建立。不能判定則停止，保留 active journal 原值。建立後重新巡檢、讀回原件及唯一性，完成核對才切換 active journal。此為協作規範，不能取代強制 CAS 或實際排他。
