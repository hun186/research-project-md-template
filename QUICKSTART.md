# 快速使用指南（一般免部署模式）

適用凍結模板 v0.2.19。無需 Apps Script、Node.js 或 API Key；代理人仍須有安全的 GitHub/GD 存取能力。以已安裝 START、AGENTS、BRANCH、MERGE、SYNC、QUEUE 為準，本指南不授予額外權限。

## 首次建立
> 我想研究〔研究標的〕，請依 https://github.com/hun186/research-project-md-template 進行研究與記憶持久化。我的 Google Drive 資料夾：〔GD URL〕。

先確認唯一私人工作區；只有已排除既有工作區且有唯一獲准初始化寫者時才初始化。不在公開 GitHub 保存真實研究資料。

## 跨對話接續
> 請依 https://github.com/hun186/research-project-md-template 接續研究專案：〔GD URL〕，幫我〔本輪目標〕。

已定位的同一對話可說「繼續研究」。新對話或切換 AI 使用完整網址及 GD 入口；先讀實際已安裝版本，GitHub 更新不等於 GD 更新。

## 成果狀態
| 回報 | 意義 |
|---|---|
| 無變更 | 純讀取或無持久價值變更，不提交 |
| 唯讀／待匯入 | 無法安全建立並讀回分支，不宣稱已同步 |
| 分支已保存，MR 待提交 | bundle 已讀回，MR 未確認；依原 ID 查核，不盲目重建 |
| 已提交，待合併 | bundle 與 MR 已讀回；後續代理人可按需讀未合併成果 |
| Main 已合併 | Gate、寫入、回執及 journal 均核實 |
| 衝突／部分失敗 | 保留原件，由獲准唯一合併者處理 |

自動提交不等於自動合併 Main。Provisional overlay 必須標示未合併，不當正式事實或使用者決策。Journal 未完成（即使 Project CLEAN）不可宣稱合併完成；依已安裝規範停止相關寫入並交由唯一獲准維護者處理。

## 需要整合 Main 時
只有實際確認其他 Main 寫者停止或隔離後，才使用：

> 本對話為〔GD URL〕專案目前唯一獲准的記憶合併者，其他 Main 寫入者均已停止或隔離。請依已安裝 MERGE、QUEUE、SYNC 規範，完整巡檢待合併 MR，逐筆驗證後合併符合 Gate 的項目，保留衝突及未核實項目，並核對回執與 journal。若排他、權限、完整性或讀回無法確認，就停止合併並回報。

這不是永久授權或強制鎖。無法確認排他時維持 SUBMIT_ONLY；每次合併重新核實，不得自行升權。

## 是否需要更新框架？
不需要跟隨每次 GitHub 更新。既有 GD 保持安裝版本，升級及回復、ACL、外傳及交易另需實際授權。Level 3 選配原型預設停用。參閱 [DELIVERY](DELIVERY.md)、[驗收手冊](service/ACCEPTANCE.md)、[START](template/START.md)、[BRANCH](template/BRANCH.md)、[MERGE](template/MERGE.md)。

## 用自然語言維護研究記憶框架
在已採用本路由的工作區使用以下口令（短口令僅限對話已明確定位框架及工作區）：
| 口令 | 預期行為 |
|---|---|
| 安裝 AI 框架 | 首次初始化或保全式遷移；已完整採用則 ALREADY_INSTALLED，唯讀提示已是最新版、已核實可用更新、無適用更新或未能查證，不重裝 |
| 更新 AI 框架 | 已採用框架才準備選擇性更新預覽；已核實無適用差異 NO_UPDATE_REQUIRED，零寫入；來源或適用性未知則 BLOCKED，不準備候選 |
| 檢查 AI 框架 | 唯讀查核安裝狀態、完整性及正式新版 |
| 回復 AI 框架 | 回復盤點與預覽，需獨立核准才可執行 |
| 繼續研究 | 正常接續，不觸發框架維護 |

舊「升級」口令仍相容，歧義先唯讀盤點。切換 ChatGPT、Claude 或 Gemini 不需重裝或更新。正式 GD 切換仍需適用驗收及獨立明確核准，GitHub 發版或維護指令不會直接更新 Main。現有安裝若尚無此路由，依原已安裝契約處理。
