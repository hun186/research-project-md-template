# ARCHIVE — 記憶濃縮與安全邏輯歸檔 v1
預設只做 logical archive：原始 sealed bundle、MR、receipt、conflict、Drive IDs、正式/TMP ID 映射與證據保持原位置及不可變；不移動、不刪除、不壓縮原件、不變更分享權限。一般研究代理人只提出必要的 Main 濃縮差異；不得直接改 Main 或標記別人的 MR。
## 候選與 Gate
只有有效唯一合併者可以標記已完成 bundle；需 QUEUE 完整巡檢、唯一且核實的 receipt、Main CLEAN、journal COMPLETED、所有依賴及映射可查、無未解歧義。未合併、衝突、待恢復、替代未解、回執缺失或未驗證的 bundle 不歸檔。不得把過期當成已完成或因數量上限刪除。已合併的父 bundle 可標記但其 receipt/映射與證據必須永久可按 ID 讀取。
標記為可省略預載的 archive candidate，預設僅在衍生 catalog 表示。若需要持久標記，建立私人且獨立 UUID 的 immutable archive marker，含 project/bundle/MR/receipt IDs、result revision、查核時間、原始檔案 ID、映射查回方式與理由；同 bundle 重試先查既有標記，不改舊標記，不以標記替代 receipt。讀取若見未解依賴、衝突或後續證據疑點，重新納入 active 視圖，不修改歷史。
## Main 記憶濃縮
沿 AGENTS 現有上限（Current Focus 5–8、Recent Outcomes ≤10、active 約 200 行或 24KB）；保留當前目標、未解風險、正式決策與替代鏈、接受的 backlog、有效證據、訂房及取消期限、付款條件、開放交接。引用原 ID 與證據，不將摘要當原始來源；濃縮或將 Main 舊資料移入 context/archive 必須透過獨立 MR、Merge Gate、SYNC；驗證所有反向引用，避免同 ID 被重新分配。不得刪除原始分支或回執。實體搬移/刪除及 retention 政策是另行設計與授權，本版不執行。

## 依任務選擇載入與保全式濃縮
既有 AGENTS/START/BRANCH/QUEUE 固定載入、穩定快照及合併閘門不變。Current Focus、Recent Outcomes、行數及容量門檻是整理提示，不是丟棄必要資訊的上限。只以已核實的 scope、schema registry、目標、來源、實際 ID 與引用決定加讀；不需要向量服務或固定模型。預設使用現有代理人，缺能力才考慮另獲授權的協作。
1. 固定載入已安裝規範、project/memory/schema 與必要同步狀態；依本輪問題找相關 objective、backlog、decision、finding、evidence、hypothesis、risk、domain 與必要 pending MR。先摘要與索引再查原件，按任務跟隨必要跨檔及跨 bundle 引用，核對正式 ID、TMP 依賴、替代與相反證據。必要來源未能安全取得時明列缺口，不把摘要當已核實原件。
2. 優先保留全部適用硬性規則、未完成事項、未解衝突、有效證據／反證、未決假設、決策及前提、期限、付款/取消條件、風險、跨批依賴與未完成交易；不得只保留支持某一結論的資料。必要引用閉包若超過本輪上下文或工具預算，縮小任務範圍、按 ID 分段處理或停止受影響的判斷／寫入；不能丟棄必要項以符合固定數量。現有固定載入義務不因預算取消。
3. 對已核實且非當前任務必要的歷史使用可追溯摘要及索引；原 ID、來源、日期、適用條件、限制、不確定性及狀態保留可查回，避免重複全載入。來源過期不等於錯誤或已完成，按該任務查時效及後續修正；證據不足標未核實。相似內容僅作檢索候選，不因語意相近、舊日期或較低相關性合併或刪除正式記錄。
4. 擬濃縮持久化時，先以一致 Main 快照與完整受影響引用盤點固定候選及保留清單，對每個被省略的必要原件提供可查回 ID/版本或摘要及路徑；驗證反向引用、可重現查回、原件完整、ID 不重用及未解事項保全。候選只提出獨立 MR，所有 Main 更新仍經 MERGE/SYNC；缺讀回、歧義、部分引用盤點或未解 journal 時不得執行不可逆處置或宣稱安全濃縮。未知領域/格式保留原件。不得新增共同可寫索引、刪除或覆寫原 MR、bundle、receipt/conflict，也不自動遷移資料。
5. 回報本輪固定及按需載入範圍、未讀／部分搜尋、待核實來源、摘要或保留項、是否已提交／合併；不因省略未讀歷史宣稱已全數查證。只有有持久價值的差異才建立 MR；純查詢、無差異或換 AI 不寫。實際 Token 用量須可觀測，否則只可報檔案／字元量或定性效益，不捏造精確節省數字。
