# BRANCH — 私有 GD 記憶分支協議 v1
正式記憶 Main = context/。一般研究代理人只讀 Main、寫自己的分支；禁止直接改 context/（含 project、memory、schema、同步紀錄）、共同佇列或別人的分支。BRANCH/MERGE/SYNC 為強制規範，取代舊版直接寫回。這是合作式隔離，不是 Drive ACL 或 Git 原子交易。
## 開始／接續
確認 project ID、workspace ID、已安裝協議版本及 Main revision、sync_state=CLEAN；若 Main IN_PROGRESS，等待下一次可驗證 CLEAN 或使用已核實舊快照並標過期，不用混合版本。讀前後核對 project 狀態/revision；若變化重讀，不能保證一致即停止使用該快照。
列舉已授權 branches/ 與 merge-requests/，以 folder/file ID 核對，而非名稱；只讀相關未合併摘要。新對話可接續明確指定的 branch ID，但不得自動接管仍有寫者的分支；無法確認舊寫者停止則新建分支並引用前序。無需使用者每輪選分支。
## 保存與提交
先依 AGENTS 的事件驅動規則核對相關 Main 記錄、已封存差異及實際交付，僅保存新的持久價值或必要接續資訊；可在同一既有授權 checkpoint 整合相關差異，不以減少 MR 為由拖延必要保存。無差異不建立分支；未知結果先核對而非標無變更。一般研究沿用本協議，不以專項驗收封包取代 bundle/MR、Main 快照或讀回。
1. 有持久變更才建立 branches/BR-<UUIDv4>，使用工具產生高熵 UUID 或 Drive 伺服器分配的唯一 ID（不能可靠取得則只輸出差異）。建立後核對唯一 folder ID、project ID、base revision。每個對話獨立分支；若建立結果未知，按返回 ID 或唯一 request token 查找，不盲目重試。重名或多個匹配停止。
2. 以不可變 change-set 保存：manifest、changes、evidence 可合為單一 Markdown bundle；分多檔時先完整寫入讀回，再發佈封存 manifest，列所有檔 ID、版本或可驗證內容摘要。未封存或不全者不得合併。後續修訂建立新 UUID bundle，引用 supersedes；不能改已提交內容。未提交草稿也僅可由唯一寫者更新。
3. 記錄變更操作 add/update/propose-retire、目標路徑、既有正式 ID 或臨時 ID、base record（涉及欄位的原值/預期不存在）、新值、證據、來源時間與限制；不提交整份覆寫 Main 文件。新紀錄用 TMP-<branch-id>-<bundle-id>-<local-counter>，所有跨檔引用用同一臨時 ID；只有合併者分配正式 ID。新 domain/schema 提交定義與依賴，不直接建立 Main 檔。
4. 在 merge-requests/ 以獨立 MR-<UUID> 建立不可變提交信封，記錄 project、branch folder ID、bundle ID、base revision、前序／替代 MR、摘要；讀回驗證。不要修改共享 queue/index。以列舉 MR 文件與 merge-history/ 回執判定 pending/merged/conflict；不信任分支內自行宣稱已合併。重試以同一 bundle ID 去重。無變更不提交。
5. 分支及 MR 都讀回才回報「分支已保存／已提交，待合併」；只成功保存分支則回報「分支已保存，MR 待提交」。兩者皆未確認則提供待匯入差異。Main revision 不因提交遞增。保留分支與證據直到確認回執；不可自動清除。
## 讀取待合併成果
其他代理人可選讀已封存且相關的 pending bundle 作 provisional overlay，標示分支/來源/未合併；不得當正式事實、已接受決策或交易確認。新研究可引用其臨時 ID 與 MR 依賴；合併時先解析依賴及 ID 映射。未確認分支所有權不編輯原分支。
## 能力降級
可建立並讀回新 GD 檔即可提交，不必有 Main 原地更新能力；不能安全建立/讀回則 READ_ONLY。任何新資料、證據、分支與回執都留私人 GD；不放公開 GitHub/分享根。不自動取得權限或排程。

## 快照與跨批次識別補強
每次讀 Main 前後核對 project ID、revision、sync_state、last_batch_id（no-op 也可能改 batch）及讀取目標的 file ID/version 或實際內容摘要；不一致則重讀或停止。無法取得可靠版本時重讀內容比對，僅為合作式偵測，不保證強一致性。已提交 bundle 各自使用唯一 bundle ID；即使同一 branch 開多批、counter 重置也不得重用 TMP ID。舊格式 TMP 引用保留原映射，不重新編號；新格式採 TMP-<branch-id>-<bundle-id>-<local-counter>。不可自動接受未經授權的外部 Main 改動；發現疑點回報，不自行覆寫。

## Pending 接續
按 QUEUE.md 先讀相關信封與最小必要 bundle；預設 10 個詳細 bundle，必要可增加。有限掃描標 PARTIAL，不推論不存在其他 MR；provisional overlay 不可冒充正式記憶。不要更新共享索引；已合併原件按 ARCHIVE.md 保留。

## 選配 service 結構化提交
只有已明確啟用且驗證的 service catalog 工作區才使用 GitHub service/CATALOG.md 的結構化 Markdown header+JSON bundle/MR 及封存 SHA-256；先寫 bundle、讀回再提交 MR，不更新已封存原件。其他工作區維持原格式，禁止擅自重寫歷史。

## 可驗證的跨代理人接續 Checkpoint
延續既有 Main／sealed bundle／MR 權威分工，不新增共同可寫 checkpoint 檔、不將 checkpoint 當鎖或授權。已提交的不可變 bundle/MR 可在既有摘要及交接段落附下列最小資訊（舊格式缺欄位仍依實際來源查證，不自動遷移）：
- project/workspace ID、installed template commit/version、memory protocol、schema version；已觀測 Main revision、last_batch_id、sync_state 及必要讀取檔案 ID／版本或內容摘要。
- 本輪目標／objective/backlog ID、實際已完成及未完成事項、必要 evidence/findings/decision IDs、下一個可執行動作；外部來源時效、尚待核實的假設及風險。摘要不替代原證據或正式決策。
- branch/bundle/MR ID（已取得者）、依賴及替代關係、未確認的保存或提交結果；MR 尚未建立時明示，禁止猜測 ID。完整 readback 後才宣稱已提交；純讀取無持久價值差異時不新增 bundle。
每次接續（含換平台、對話重開或中斷）先依 START/AGENTS 重讀權威工作區、已安裝規範、project/memory/schema，核對 journal 是否完成及前後快照；再按 QUEUE 查回相關已封存 bundle/MR 及有效回執、衝突與替代關係。不依舊對話的摘要、模型自述、同名檔、快照 revision 或舊授權直接操作。No-op 仍可能更改 batch；同 revision 不代表同快照。
- 已核實合併：以當前 Main 與正式 ID 映射接續，不重放原 bundle 或重做已完成工項。若後續有替代或衝突歧義，分開保留歷史事實與當前阻擋，不推定所有歷史仍有效。
- 已封存未合併：按需讀取 provisional overlay 並標示依賴、來源及未合併；不將 TMP ID 當正式 ID，不覆寫別人分支。若已替代，查回可核實後繼；多分叉、未知或不穩定清單停止相關合併或接管，不選較新者取勝。
- 未提交、結果未知：依原 ID／唯一 request token 核對已存在原件、封存及讀回；已存在 MR 不再建；只能確認 bundle 而未確認 MR 則標示保存／待提交。只有可靠證據證明無 MR、且有提交權限，才用同 bundle 建立信封；不能判定時維持待確認，不盲重試。
- Main/契約變動、未完成 journal、檔案摘要或 scope 不符：不沿用 checkpoint 授權或先前驗收；重新定位、取得穩定快照、重新載入並核對現有變更與證據。未完成 journal 或不明維護仍依 START 停止寫入；未核實舊寫者已停止則不得編輯其分支。
- 無法讀取必要來源、無安全讀回能力或平台工具差異：明示 BLOCKED/READ_ONLY 或待匯入差異；不假稱跨平台同步或冷啟動通過。不自動觸發外部模型、升級、Main 合併或排程。
交接依原有持久變更提交規則保存；不可為純查詢或只因換平台製造無意義 MR。只有有效唯一合併者可把需長期保留的摘要整合至 Main memory/backlog，按 ARCHIVE 保留原件。未持久化草稿與已提交成果必須分開回報。

## 交付中斷核對 checkpoint（與既有封存格式相容）
有持久價值的交付在既有可用摘要/交接欄位記錄非結構性核對資訊（不改 service JSON schema）：objective/backlog ID、已核實 project/workspace/installed version、base revision/last_batch_id、必要 evidence/artifact ID 或 TMP 引用、實際成果 ID/版本或內容摘要與讀回結果、預定操作及實際結果、branch/bundle/MR ID、有效回執/映射、未確定步驟、下一步。只存於原本已授權的私人位置；不是新共享 checkpoint、鎖或授權。若現有格式不支援，回覆待匯入差異，不破壞 schema。
重新接續先依 START Context Gate，核對成果目的地及已有 artifact ID/版本、既存證據 ID/來源與既存 sealed bundle/MR/receipt；將已完成事實和現行可用性分開。對未知建立結果先查原 ID/唯一 request token 及相關清單；若不能證明不存在、不確定清單完整、目標或內容不符，保持 PARTIAL/BLOCKED，不盲重試或覆寫。確認成果已存在且符合本輪交付則僅補尚缺的授權記憶差異；同一 bundle 已存在不得重送；已合併不得重放。新差異仍按原 base/依賴/TMP ID、封存、MR、讀回及合併 Gate。若無法在副作用前可靠保存操作關聯或取得可查回的 ID/token，先不要執行需要可靠復原的新增操作；無能力時回報安全待辦，不假稱可保證冪等。

## 多代理人研究交接（選配 RARM-COLLAB-1）
協作規劃、封包、接收回執與結果 REVIEWED 不構成記憶 MR 或正式回執。只在已核准私人位置查回，禁止將協作封包直接放入既有 service JSON payload、共享 queue 或 Main。若有持久價值，代理人依既有 BRANCH 在自己的 bundle 摘要/交接欄位記 task/spec/role/round/attempt 的非敏感內部參照、研究來源、適用快照、尚未合併依賴及結果限制；不改 schema，不把未驗證結果升為事實。普通讀取、規劃或無差異不製造 MR。
協調者透過 QUEUE 查已有相關 MR/回執，按需讀取 provisional 結果。若前任已提出差異，原件不動；只補新的、可核實且不重複的整合差異，明確標依賴，待有效回執解析 TMP ID；不能核實則保留待處理。由唯一獲准合併者依原 MERGE/SYNC 處理，無有效排他則 SUBMIT_ONLY。不同代理人互相同意不等於使用者核准或 Main 合併權。

## 跨會話批次與累計資源 Checkpoint（AG-036 適配）
若存在經核准可跨會話沿用的研究批次或工作窗口，沿用既有不可變 bundle/MR 的摘要與交接欄位記錄（不新增共享可寫檔、不改 schema）：可核對的 owner 授權參照、工作區／工項範圍與允許操作、適用上限、已對帳累計用量與剩餘量（未觀測標 `UNKNOWN`）、效期或停止原因，並區分本機／未提交草稿復原位置與已讀回的遠端 GD 結果。
接續時須重新核對原授權、是否撤銷及後續消耗；換會話、換平台或換工具絕不重設累計上限。受控維度的必要用量若無法確認或為 `UNKNOWN`，fail closed 停止可能超限的操作（`BLOCKED`），僅保留可證安全的工作與缺口。
