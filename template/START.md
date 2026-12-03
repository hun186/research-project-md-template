# START — 統一啟動與接續協議
所有代理人共用。使用者最新明確要求優先；本規範不授予額外權限。
首次：「我想研究〔標的〕，請依 https://github.com/hun186/research-project-md-template 進行研究與記憶持久化。我的 Google Drive 資料夾：〔GD URL〕。」
接續：「請依 https://github.com/hun186/research-project-md-template 接續研究專案：〔GD URL〕，幫我〔本輪目標〕。」
已定位的同一對話可說「繼續」。首次或陌生代理人須實際讀取 GitHub README、START 與版本 commit；名稱不可可靠定位時才要求網址或副本。
## 最少資訊
從本輪、已知對話、已授權專案提取標的／範圍、GD folder ID、目標。標的可以是問題、實物、議題、人物、公司、技術、政策或跨領域工作。期限、研究方法、格式、預算可未定；不要假造偏好。缺唯一工作區或研究標的才問必要問題；不重問已知資訊。
## 模式
- NEW：確認沒有既有工作區且具安全讀寫權限，按 BOOTSTRAP 初始化。
- RESUME：定位既有 project ID、folder ID、schema、revision、狀態，使用已安裝規範；遇未完成同步先停止寫入並交由唯一獲准維護者處理，再讀取 AGENTS、project、memory、schema。
- MIGRATION：只有舊版／異架構需要升級才使用；先做 ID/欄位對照、備份，重大 schema 變更須使用者同意。不得靜默替換已安裝版本。
- READ_ONLY：可讀但不能安全建立分支或權限未知；提供可匯入差異，不宣稱同步。
## 定位與安全
可接私有 AgentContext 或資料夾根。先查根下既有工作區，再以完整根 ID 搜尋已授權私人 AgentContext--<root-folder-id>；從 project.md 核對實際 root ID。Drive 可重名，不用名稱替代 ID。多個匹配、權限不明或不可排除既有工作區時，停止建立並請提供唯一私有入口。
共享根含外部讀者或繼承權限不明時，內部記憶放獨立私人目錄；只在私有 project 記錄分享根 ID，不在共享根放私人入口或改權限。無法安全隔離則降級或請提供私人入口。
## 啟動後
回報 mode、project ID、revision、是否可寫。新專案記錄所用模板 commit；既有專案依已安裝版本。按 AGENTS 執行，持久變更按 BRANCH 提交並讀回；純讀取不寫。不依對話記憶代替 GD。

## 分支協議啟動閘門（優先於舊版直接寫入）
檢查已安裝 memory_protocol=branch-v1；未安裝時按 MIGRATION 安全升級，不直接寫舊 Main。NEW 與 MIGRATION 均需唯一協調寫者，不能排除並行初始化或舊 session 寫入便停止。RESUME 預設 SUBMIT_ONLY；只要能建立及讀回分支可正常研究，即使不能原地更新 Main。讀前後驗證 Main CLEAN/revision；遇未完成同步按 BRANCH/MERGE 處理，不由一般代理人修復 Main。回報 branch/MR 狀態與 Main revision。

選配 Level 3 服務不是 NEW/RESUME 的前提；普通代理人不得因讀到新版 GitHub 就安裝或啟用服務。已啟用服務的工作區僅由 owner 執行維護及 journal 恢復；未確認則保留待合併。

## 已安裝版本與舊對話
每次 RESUME 及持久化前重讀 project 的 template_commit、template_version、revision、sync_state；與先前讀取的契約不一致即停止寫入、重新載入已安裝規範並重建或重驗分支。未完成升級或回復（包括 CLEAN 但維護 journal 未結束）不得提交或合併；維護者必須在排他窗口結束前確認交易完成。無法核實安裝契約或維護狀態則只讀。這是協作規範，不是對舊客戶端的強制 ACL。
