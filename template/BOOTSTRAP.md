# BOOTSTRAP — GD 初始化與遷移
依 START 判斷模式。候選版本僅能依 START 的隔離 TEST_ONLY 核准及獨立驗收準備；核對實際候選來源、合成 fixture、唯一維護者及操作授權，不能將一般 NEW/MIGRATION 當成候選採用許可。先核對模板來源 commit、檔案清單、唯一根與私人工作區、實際讀寫能力。不能確定既有狀態或安全權限，不盲建副本。
## NEW
1. 根目錄 ID 綁定；依 START 確認安全的私人工作區。如共享根，私人 AgentContext 使用完整 root ID 命名並先排除既有匹配；不得變更分享權限或洩露私人入口。確認允許的讀者與寫者。
2. 在授權工作區建立 AgentContext（若入口即私人 AgentContext 則直接使用），逐檔建立 template/ 相對路徑的 UTF-8 Markdown，保留 .github、domain、archive。Drive 可重名，按 folder/file ID 記錄映射。已有同名檔則先比對，不新增重複檔。
3. project 設 INITIALIZING、唯一 project ID、root/workspace ID、schema version=1、template version/commit、timezone、revision=0、權限核對時間；不確定欄位 Unknown。列既有資料標題及 ID 到 artifacts，選讀相關來源，不覆寫原始檔。
4. 根據本輪標的填 objectives、memory、preferences；依 DOMAIN 選研究方法及最小必要領域結構。不強制固定日期、地點或預算。
5. 驗證必要檔案、索引、唯一 ID、來源引用與權限、實際讀回；成功才 INITIALIZED、revision=1、sync CLEAN。部分失敗維持 INITIALIZING 並記未完成差異；下輪從已建立 ID 恢復。
## RESUME／MIGRATION
同一 project ID 及工作區；讀 project/memory/schema、未完成同步；保留資料、來源、原 ID 及歷史。只補確認缺少的檔。升級先比對 schema、版本、入口及記錄格式，保存必要舊版本、映射與復原步驟。重大結構變更須確認，不把旅遊專案自動遷移。依 MIGRATION 與唯一寫者 SYNC 完成驗證；不能安全寫入採 READ_ONLY。

## branch-v1 初始化／升級閘門（優先）
初始化與遷移必須先確認唯一協調寫者，停止舊版 Main 寫者；不能確認就不建立或更新 Main。依 MIGRATION.md 建立私人分支及 MR/回執/衝突目錄、設定 memory_protocol=branch-v1、merge_mode=SUBMIT_ONLY、sync_state=CLEAN；讀回驗證後才 INITIALIZED。保留原有資料 schema、正式 ID、權限；舊 journal 未完成先由受控寫者恢復。日常研究不走初始化路徑，不改 Main，只依 BRANCH 提交。MERGE Gate 是唯一日常 Main 更新入口。

## 單一 AI 平台自主完備性（AG-035）
安裝與初始化不以訂閱第二家 AI 廠牌、啟用多代理人協作或預先配置資源設定為前提。明確區分 Web／Connector 顯式入口與原生自動載入；Connector 等效工作線須核對精確 folder/file ID、預期狀態與逐檔讀回，不得以 Connector 遠端操作宣稱本機檔案系統或原生冷啟動證據。框架回復屬非破壞性操作，絕不回退既有研究資料、記憶、證據或成果檔。
