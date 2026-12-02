# SYNC — 持久化、驗證與恢復
權威為 GD 中 UTF-8 Markdown；CLI、本機及聊天記憶僅工作副本。同步不是分享／發布授權。
## 正常變更批次
1. 讀 project ID、workspace ID、revision、sync_state、已授權檔案 ID 與修改時間/版本；查未完成 journal。純讀取無變更則停止，不更新時間或 revision。
2. 形成最小差異：既有檔 ID、預期舊版本/內容、修改 ID、新內容；新增檔須先確認不存在。以 evidence/record ID 保留來源及替代關係。
3. 寫前重讀 project 與目標版本；有變更依 ID 合併或停止。若工具可條件更新則使用；不能條件更新，僅允許一個協調寫入者，不能保證時停止並提供差異。revision 不是原子鎖，不能宣稱交易性或跨檔原子性。
4. 寫 private context/sync-journal.md：batch ID、base revision、目標檔案/ID、預期版本、必要復原資訊或差異、pending 狀態（不存秘密）。讀回確認；將 project sync_state 標 IN_PROGRESS 且保留 base revision。若 journal 或標記失敗，不繼續。逐檔按依賴寫入、讀回確認內容及 ID，更新 journal 已完成列表。新檔／schema 一起驗證；不可用新同名檔冒充原地寫入。
5. 所有目標確認後，更新 memory（焦點、交接、近期成果），再讀回；更新 project revision=base+1、last_updated、sync_state=CLEAN、last_batch_id，讀回；最後 journal 標 COMPLETED 並讀回。僅在全部成功後回報已同步。
## 中斷或失敗
下輪先讀 journal、project、實際檔案版本；若 project 已 CLEAN 且 last_batch_id 相符但 journal 尚未完成，驗證所有目標後只補完成標記，不再加 revision。其他中斷依逐檔讀回比對，未寫部分重試或合併，不能確定則停止並請使用者處理衝突；不要回滾他人後續更新。未完整驗證時回報部分失敗或待同步，列實際確認、未確認及差異；不得虛報。必要時以安全方式提供可匯入差異（path、ID、base revision、變更內容），不發布到 GitHub。
## 權限與並行
每次確認目標私人工作區及權限；禁止未授權改分享。若無原地 Markdown 更新能力、只可建立副本或權限未知，READ_ONLY。多代理人可並行研究；寫入需條件更新或單寫者協調，無法保證時停止。不要用對話記憶、名稱、時間戳或自訂 revision 假裝鎖。
