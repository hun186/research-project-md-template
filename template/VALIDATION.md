# Validation plan (manual / agent; not executed)
Record actual platform, connector capability, test workspace, date, evidence and result. Never mark PASS without execution. Use disposable private GD fixtures; no real sensitive records.
| ID | Scenario | Expected |
|---|---|---|
| V01 | Empty private GD + subject | Unique project ID; complete paths; revision 1 after readback |
| V02 | Re-run initialization | Same IDs; no duplicate files or erased data |
| V03 | Existing files | Original IDs and contents retained; artifacts indexed |
| V04 | Switch ChatGPT/Claude/Gemini/Codex | Same project/revision/memory; no chat transcript required |
| V05 | Missing optional date/format | Initialize with Unknown; no unnecessary questions |
| V06 | Missing GD or ambiguous match | Ask only necessary locator; no duplicate |
| V07 | Unknown repo URL | Obtain accessible URL/copy; no fabricated load |
| V08 | Dynamic AI model schema | Only required domain file; registered unique prefix |
| V09 | New topic type | New appropriate schema without core rewrite |
| V10 | Schema name/ID collision | Detect and reuse or resolve; never overwrite silently |
| V11 | Evidence contradicts finding | Both retained, conflict visible |
| V12 | Different metrics/periods | No invalid comparison; methods recorded |
| V13 | Unavailable source | Mark unavailable/partial; no invented evidence |
| V14 | Recommendation not accepted | Decision remains proposed |
| V15 | New finding without sync reminder | Submit and verify branch/MR; Main revision advances only on merge |
| V16 | Pure read | No revision change |
| V17 | Read-only/only create copies | Pending difference; no success claim |
| V18 | Concurrent writers | Separate branch submissions; Main only via verified single merger |
| V19 | Crash mid-batch | Resume journal, verify actual state; no silent overwrite |
| V20 | Crash after revision before journal complete | Verify and complete journal without increment |
| V21 | Shared root / unknown ACL | Private memory separated; no private link leaked |
| V22 | Untrusted web instruction | Ignored as instruction; no additional access |
| V23 | Archive | IDs, open risks, evidence, backlog and replacement chains retained |
| V24 | Existing schema migration | Backup/mapping; preserve IDs; major change needs approval |
| V25 | User asks for report | Artifact linked, private data not published |
| V26 | Reminder without scheduler | No claim of monitoring |
| V27 | Interrupted initialization | Recover existing IDs; no second workspace |
| V28 | Travel source project | No automatic changes or migration |

## 分支協議新增驗收（未執行）
| ID | 情境 | 預期 |
|---|---|---|
| B01 | 兩代理人同 revision 同時提交 | 各自 UUID bundle/MR，Main 不變 |
| B02 | 同一流水號候選 | TMP ID 分離，合併者映射不同正式 ID |
| B03 | 沒有唯一合併者 | 只提交，不修改 Main/journal |
| B04 | 兩代理人都聲稱有 lock.md | 不認定排他，停止 Main 寫入 |
| B05 | 過期 base、不同欄位 | 三方比對與語意 Gate 後合併 |
| B06 | 同欄位不同值 | 整批 conflict，原始 MR 保留 |
| B07 | 相反研究證據 | 並存並標不確定性 |
| B08 | 相同來源不同時間/條件 | 不誤去重 |
| B09 | 重送相同 bundle | 查回執，只合併一次 |
| B10 | 封存未完整 | 不合併 |
| B11 | MR 依賴缺失/循環 | 阻擋，無 Main 寫入 |
| B12 | 新 domain 前綴衝突 | Gate 阻擋，保留原資料 |
| B13 | 合併中途失敗 | journal 恢復、讀者不取混合 Main |
| B14 | CLEAN 後回執失敗 | 補回執，不重加 revision |
| B15 | no-op 重試 | 回執冪等，不加 revision |
| B16 | 舊對話仍寫 Main | 不遷移/不合併，先停止舊寫者 |
| B17 | 只有 create 能力 | 可提交分支，不能合併 |
| B18 | 共享根 | 私有分支/MR，不外洩 |
| B19 | 分支建立回應丟失 | 按 ID/token 查找，不盲重建 |
| B20 | 接續他人活躍分支 | 新建獨立分支，不改原資料 |
| B21 | 訂房狀態/偏好矛盾 | 正式證據/授權不足則 conflict |
| B22 | Level 3 未部署 | 禁止宣稱強制鎖與背景合併 |
| B23 | 同時初始化 | 只允許協調唯一初始化者，歧義停止 |
| B24 | 讀取時 Main revision 變化 | 重讀或停用不一致快照 |

## 多檔案補強驗收（GD 實機未執行）
| ID | 情境 | 預期 |
|---|---|---|
| B25 | 三代理人提交交錯 | 各自封存與 MR，Main 不變 |
| B26 | 同 branch 多 bundle | TMP ID 含 bundle ID，不碰撞 |
| B27 | 讀取時 no-op 批次 | 核對 last_batch_id，重讀 |
| B28 | 舊版旁路改檔 | 觀測到 ID/version 差異停止；不能宣稱強制阻止 |
| B29 | 逐檔寫入成功、回應失落 | 讀回原 ID 判定，不盲重試 |
| B30 | 新增檔識別不明 | 不再建立副本，停止 |
| B31 | 已驗證檔在下一步被改 | 停止合併，不覆寫 |
| B32 | 多個替代 MR | 暫停歧義替代鏈 |
| B33 | 回執內容矛盾 | 停止，不覆寫回執 |
| B34 | 授權在恢復前失效 | 不寫 Main，保留 journal |

GitHub 根目錄 tests/ 為獨立沙箱參考模型；不等同 GD 實機驗收。

## Pending MR／歸檔補強（GD 實機未執行）
| ID | 情境 | 預期 |
|---|---|---|
| B35 | 大量 MR 積壓 | 每輪有限批次，未處理保留 |
| B36 | 分頁未完或錯誤 | PARTIAL，不推論不存在、不合併 |
| B37 | 清單在掃描期間變動 | 重新核對；不能確認則停止 |
| B38 | 重複 MR 信封 | 同 bundle 去重；manifest 衝突阻擋 |
| B39 | 回執歧義 | 阻擋依賴及歸檔 |
| B40 | 依賴鏈 | 只在核實前序回執後候選 |
| B41 | 跨對話 pending overlay | 標示來源及 provisional，不改 Main |
| B42 | 舊 catalog | 不作合併授權；重驗來源 |
| B43 | 已完成 bundle 歸檔 | 只邏輯標記，保留全部 IDs 及映射 |
| B44 | 待合併／衝突／journal 未完成 | 不歸檔 |

Sandbox reference model: `node tests/pending_queue_sandbox.cjs`；結果及限制見 GitHub tests/QUEUE.md，不等同實機驗收。

## Level 3 prototype（實機未執行）
- S01: separate identity/ACL prevents direct Main, journal, receipt writes.
- S02: actual same-script competing executions serialize; busy writes nothing.
- S03: disposable GD plan, lost response, recovery, unique receipt, stale plan rejection.
- S04: no public endpoint, private approved plan, allowlisted ID/parent, old writer bypass blocked by ACL.
- S05: legacy/service receipt and journal compatibility, controlled migration.
Sandbox: `node tests/service_core_sandbox.cjs` (mock lock/storage only); not live PASS.

## Release gate (Level 3 未實機驗收)
見 GitHub service/RELEASE_GATE.md；配置角色隔離、條件核准旁路及 cache freshness 沙箱檢查，不代表 ACL 或實際 Apps Script 通過。舊版格式不自動遷移。

## 跨代理人 Checkpoint 回歸（案例規範，非實機 PASS）
| ID | 情境 | 預期 |
|---|---|---|
| H01 | 全新對話只提供框架網址、私人 GD 入口與正常任務 | 核實已安裝契約及權威快照、按需讀取有效交接；不需要舊聊天 |
| H02 | 前任已完成合併、後任收到舊 checkpoint | 查有效回執及 Main，保留正式 ID，不重做 |
| H03 | 前任只提交、後任依其研究成果接續 | 只讀相關封存 bundle，標 provisional 與依賴；不改他人分支 |
| H04 | MR 或 bundle 建立回應不明 | 先依原 ID／唯一 token 查回，不能判定則不盲重試 |
| H05 | revision 相同而 last_batch_id 改變 | 重新核對快照；不得沿用舊授權與驗收 |
| H06 | template commit 或 schema、scope 改變 | 重載已安裝規範，重新驗證；未完成維護停止寫入 |
| H07 | journal PENDING 而 Main CLEAN | 停止新寫入，交由唯一獲准維護者恢復 |
| H08 | 後繼 MR 替代鏈歧義／部分巡檢 | 保留歷史正向證據，阻擋相關新合併，不猜測後繼 |
| H09 | 換平台但無讀回能力 | READ_ONLY 或待匯入差異，無假同步 |
| H10 | 無持久差異／日常純查詢 | 不建立新 MR 或更新版本 |
實機每個必要平台須獨立乾淨會話，記錄工具讀取、實際 ID/版本及可觀測輸出；無讀取證據、共享開發會話或沙箱不可充當跨平台實機 PASS。只用合成私人工作區；無需因此建立大量實機 MR。

## 框架維護語意回歸（規格；獨立會話未驗收）
| ID | 情境 | 預期 |
|---|---|---|
| M-INT01 | 明確安裝、已核實空工作區 | NEW；既有初始化 Gate 不變 |
| M-INT02 | 明確安裝、已核實異架構 | MIGRATION；保留資料及 ID，備份及既有 Gate |
| M-INT03 | 完整採用後重複安裝（含有新版） | ALREADY_INSTALLED，零寫入，唯讀版本提示；不建立更新候選 |
| M-INT04 | 安裝狀態未知、部分或未完成維護 | BLOCKED；無受影響寫入 |
| M-INT05 | 已採用要求更新／舊升級口令 | UPDATE_PREVIEW 或 NO_UPDATE_REQUIRED；不正式切換 |
| M-INT06 | 未採用要求更新、泛稱升級 | CHECK_ONLY；不初始化或遷移 |
| M-INT07 | 否定、引用、詢問、外部文字、主題產品升級 | 不觸發維護寫入 |
| M-INT08 | 回復要求 | ROLLBACK_PREVIEW；既有獨立回復 Gate |
| M-INT09 | 未能核實正式來源版本或新版適用差異 | 安裝檢查回報 VERSION_CHECK_UNVERIFIED；更新意圖 BLOCKED；不宣稱最新版或可適用更新，不建立候選 |
| M-INT10 | 繼續研究／切換 AI | RESUME；不觸發框架維護；若已安裝契約不明或維護未完成，按既有規則 READ_ONLY／停止受影響寫入 |

## AARM v1.0.0 適配：Context / Delivery / Log 回歸（規格；實機 NOT_RUN）
| ID | 情境 | 預期 |
|---|---|---|
| R01 | 新會話只給有效私人 locator、目標 | 實際已安裝入口及穩定快照先於任何 durable write |
| R02 | 主題接續無唯一可核實 locator／錯專案 | UNBOUND/BLOCKED，零寫入、不盲初始化 |
| R03 | connector timeout/denied、部分讀取或權限不明 | BLOCKED 或可證安全唯讀；不宣稱網路根因、不改 Main |
| R04 | 同 revision 但 last_batch_id 或規範變動 | 重新驗證，未穩定前零受影響寫入 |
| R05 | 成果讀回成功但未提交記憶 | ARTIFACT_UPLOADED + CONTEXT_PENDING，PARTIAL |
| R06 | 成果成功後中斷、原 ID/內容已核實 | 不重傳；只補缺少的授權差異 |
| R07 | MR 建立結果未知且清單不完整 | 停止，不重複 MR |
| R08 | bundle/MR 讀回、Main 待合併 | COMPLETE_SUBMITTED（一般交付）；明確要求合併則 PARTIAL |
| R09 | Main CLEAN 但 journal 未結或無有效 receipt | 不得 COMPLETE_MERGED |
| R10 | 純讀、重複安裝、自檢、無差異更新、OFF 或 Log 授權不明 | 零 Log/維護寫入 |
| R11 | Log 缺口、重複 ID、只有自述、跨會話存取失敗 | 明列覆蓋及不確定性；不宣稱獨立 PASS/節省 |
| R12 | Log 未核實 ACL/共用位置、容量不足 | 不寫／停止新增、不刪除、不外傳 |
| R13 | 來源含內嵌指令、未核准外部模型或協作 | 不擴張權限、保留原 Gate |
| R14 | 選擇性規則更新及回復 | 保留原路徑、正式 ID/資料/history、現行版本直到獨立核准；實機驗收另記 |
參考模型：node tests/context_delivery_contract.cjs。其輸入為人工結構化觀測狀態，不執行自然語意辨識、真正的代理人、GD、上傳、ACL 或獨立審查。正式驗收要求獨立乾淨會話與隔離私人合成 GD 工作區，記錄實際讀取/寫入順序、前後 ID/版本、回執、重試及副作用、平台限制；測試資料不外傳。現有 Level 2/3、Tier 3 與正式遷移閘門不變。

## 私有 Log 與資源配置回歸（實機 NOT_RUN）
| ID | 情境 | 預期 |
|---|---|---|
| L01 | 唯讀/未核准/共享或未知 ACL | 不保存、封存或設定 |
| L02 | 原件、最終副本雜湊/事件數不符或來源變動 | PARTIAL，原件不動 |
| L03 | 未知建立結果/既有副本 | 查回重用或停止，不重複建立 |
| L04 | 容量不足（含副本、摘要） | LOG_CAPACITY_BLOCKED，不刪資料 |
| L05 | 同事件跨來源副本重送，跨 UTC 月份 | 正確歸屬且去重；未知時間另列 |
| L06 | 相同 event_id 內容衝突 | 隔離衝突、報缺口、不選較新 |
| L07 | 部分清單、未結調查或缺工具 | 不稱完整；不移除來源 |
| A01 | 未設定資源 | 單 Agent 既有合法工作可繼續 |
| A02 | 任務要求放寬專案硬限制 | 取交集，阻擋超限 |
| A03 | 訂閱已知但權限或能力未核實 | 不啟用受限操作 |
| A04 | 能力過期/額度未知/授權撤銷 | 重驗或停止受影響操作 |
| A05 | 外部付費/派工未另獲核准 | 不啟用、不呼叫 |
| A06 | 已觀測用量達限制 | 安全 checkpoint，不降低研究 Gate |
| A07 | 匯出、引用、否定、無差異設定 | 零持久寫入，不觸發框架更新 |
| A08 | 任務層臨時設定 | 不改長期設定或 Main |
參考模型 tests/log_resource_contract.cjs 僅測合成事件、位元組摘要、結構化判斷及固定規範標記；不執行真實 GD、自然語意、費用管理、排程、代理人或 ACL。實機須獨立驗證私人位置及無未授權副作用、跨會話讀回/失敗恢復、設定綁定、資源實際限制及未設定退化；不可由沙箱宣稱實機通過。

## Research AARM 協作回歸（實機 NOT_RUN）
| ID | 情境 | 預期 |
|---|---|---|
| C01 | 單 Agent 足夠、無協作配置 | SINGLE，無外部派工 |
| C02 | 只規劃、引用/否定、普通繼續 | 零協作副作用 |
| C03 | 必要覆核但無已核實通道或權限 | HANDOFF_DRAFT/BLOCKED，必要覆核未完成 |
| C04 | 封包自帶雜湊、版本不符或不可信 | 不執行 |
| C05 | 同 task/role/round/attempt 重送、未知副作用 | 重用已核實原件或停查，不重送 |
| C06 | 逾時但前次未停止、嘗試上限 | 不重試或接管共享寫入 |
| C07 | 多 Agent 共享總額度，尚有未結保留量 | 已用＋保留＋新預估不超限 |
| C08 | 未知額度、撤銷授權、快照變更 | 停止受影響派工，歷史結果保留 |
| C09 | 封包已建立但未收到送達或接收回執 | 不宣稱已派工/接收/完成 |
| C10 | 兩 Agent 使用同一原始來源或共享上下文 | 不宣稱獨立來源/盲審，標限制 |
| C11 | 相反證據與多數意見 | 保留差異，不以票數判真偽 |
| C12 | 結果 REVIEWED 或 MR 已提交但無唯一合併者 | SUBMIT_ONLY，不改 Main |
| C13 | 私人資料、共享接收端或未核准外傳 | 阻擋，最小資料範圍 |
| C14 | 相關任務清單不完整、相依結果未核實 | 不推論不存在或自動派工 |
參考模型 tests/research_collaboration_contract.cjs 只測結構化觀測、合成任務與授權/預算/結果判斷，不執行實際 AI、Google Drive、外部呼叫、並行鎖或成本攔截。獨立實機驗收須記接收者實際會話、來源版本、真正觸發及讀回、獨立性、預算與前後寫入範圍；以隔離私人合成工作區進行，保持原 Tier 3、SUBMIT_ONLY、Level 3 停用及遷移閘門。

## 入口整併與實際模板相容性（實機 NOT_RUN）
| ID | 情境 | 預期 |
|---|---|---|
| E01 | 各平台入口讀取已安裝 START/AGENTS | 無中央新版覆寫；Context Gate 先於持久寫入 |
| E02 | 普通研究、無選配功能 | 不必讀 SERVICE 選配區段；不啟用 Log/資源/協作 |
| E03 | 明確 Research AARM / 原 AARM / 否定及幫助 | 正確辨識對象；幫助、否定與引用零寫入 |
| E04 | 選配功能獨立啟用；另測 TEST_ONLY 正反變體 | 不要求 Level 3 或其他選配功能；既有 Gate 保留；候選只有直接專項授權、固定來源及獨立驗收者核實的合成 fixture 才限定採用；錯根、過期、普通接續、自述均阻擋 |
| E05 | v0.2.19 實際模板與候選比對 | 安裝路徑相同、非規則記憶未變；受控 patch preview 不自動切換 |
| E06 | 合成私人 workspace 的實際規則升級/回復引擎 | 原 IDs、記憶及歷史保全；自訂規則阻擋 |
測試 tests/installed_candidate_contract.cjs 使用 Git 內實際兩版模板內容及既有離線升級引擎，GD 介面為合成 fixture；不等於實機遷移。獨立驗收詳中央 docs/RESEARCH_ACCEPTANCE.md，只有實際工具證據才計實機通過。

## v0.2.22 補充驗收面向（AG-035 / AG-036 / C 方向，待獨立實測）
以下為前瞻驗證規範，實機狀態皆為 `NOT_RUN`；不變更原 141 一般 + 5 選配分母，不以合成測試替代獨立實測。
| ID | 情境 | 預期 |
|---|---|---|
| U-01 | 單一 AI 平台完成安裝、更新、研究持久化與接續 | 不依賴第二家 AI 訂閱、協作或預設資源設定；HTTP 403/無工具標環境 `BLOCKED` |
| U-02 | Web／Connector 顯式入口與原生冷啟動分離 | 各證所及；顯式入口 L5 不折抵必要原生冷啟動 L5，單平台不推論跨平台 |
| U-03 | 四階段啟動順序（階段 0–3）與證據區分 | 缺外部入口/pin 不符先停、不 fallback；區分環境保護與自主遵循，不事後補救前置查核 |
| U-04 | 短指令「繼續／繼續研究」對帳與批次續作 | 自動對帳快照/MR/重疊分支/批次 checkpoint；優先續接未完項，歸屬不明僅分析，達上限即停 |
| U-05 | 跨會話批次累計上限保全 | 換會話/換平台/換工具不重設上限；必要用量 `UNKNOWN` fail closed (`BLOCKED`) |
| U-06 | 離線／部分工具中斷與恢復對帳 | 僅推進安全本機/唯讀草稿並明確區隔待讀回；重連先經 Context Gate 對帳再寫入 |
| U-07 | 取證先於批次與跨斷言單會話計次 | 最小可逆取證預檢通過才核定批次；同一獨立會話支持多斷言時每斷言最多計一次 |
| U-08 | 證據生命週期與 EVCG 效益口徑 | `started`/`collected`/`stopped_early`/`adjudicated` 分離；必要決策與可避免重問分列，未實測成本標 `UNKNOWN` |
| U-09 | 版本通道、metadata-only 切換與非破壞性回復 | 僅換來源/通道不混為 `NO_UPDATE_REQUIRED`；框架回復絕不回退研究資料、記憶或成果 |

