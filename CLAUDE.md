# CLAUDE.md

本檔案為 Claude Code 在此專案工作時的指引。

## 專案概述

DM Maker：房仲用的 Windows 桌面工具。匯入「新進案源」Excel（參考 `0703-0709新進案源.xlsx`），自動排版成 DM 直式長圖（參考 `dm.png`、`card.png`），輸出 PNG 或 PDF。

## 常用指令

```bash
npm run dev          # 啟動 Electron 開發模式（electron-vite dev + HMR）
npm run build        # production build（輸出到 out/）
npm run typecheck    # tsc 檢查 web 與 node 兩個 tsconfig
npm test             # vitest 單元測試（一次性）
npm run test:watch   # vitest watch 模式
npm run dist         # build + electron-builder 打包 Windows NSIS 安裝檔（輸出到 release/）
```

單獨跑一個測試檔：`npx vitest run src/domain/__tests__/excel-mapper.test.ts`

## 技術棧

- **electron-vite** + Electron + React 18 + TypeScript（strict）
- **Tailwind CSS v4**（CSS-first 設定於 `src/styles/globals.css`，無 tailwind.config）+ **shadcn/ui**（元件手動維護於 `src/components/ui/`，亮色模式）
- **exceljs**（main process 讀 xlsx）、**zod**（資料列驗證）、**zustand**（狀態）
- **html-to-image**（DOM → PNG，pixelRatio 2）+ **pdf-lib**（PNG → 單頁 PDF）

## 架構

三個進程入口（electron-vite 分開打包，見 `electron.vite.config.ts`）：

- `electron/main/`：主進程。`index.ts` 建立視窗；`ipc/` 內每個檔案負責一組 IPC handler（excel 讀檔、images 資料夾掃描、export 存檔、settings 設定檔、assets 素材庫），**只做 IO，不做業務邏輯**
- `electron/preload/index.ts`：contextBridge 白名單，暴露 `window.api`
- `src/`：renderer（React）

renderer 分層：

- `src/shared/`：main 與 renderer 共用的 IPC 契約（`ipc-types.ts`）與純函式（`image-match.ts`）。main 以相對路徑 `../../src/shared/...` 匯入
- `src/domain/`：領域模型與純邏輯 — `types.ts`（Property / DmBlock / DmDocument）、`excel-mapper.ts`（zod 驗證＋列→Property 轉換）、`dm-factory.ts`（建立 DmDocument、預設文案）
- `src/store/dm-store.ts`：zustand，單一 store，所有更新走 immutable spread
- `src/templates/`：**版型註冊制**。`types.ts` 定義 `DmTemplate` 介面（含畫布 `width`/`height`，預覽的縮放與「檢視整張」以此為準），`registry.ts` 註冊；`weekly-deal/` 為預設版型（943px 寬，依 dm.png 重現）。新版型＝新資料夾＋在 registry 註冊
- `src/features/`：UI 面板，依功能分（hero / import / editor / layout / preview / export / settings）
- `src/App.tsx`：頁面路由（hero 入口頁｜settings 設定頁｜editor 主編輯頁）；主編輯頁為 VSCode 式三欄佈局（活動列｜側欄｜預覽），側欄工具：匯入（含物件卡片內容編輯、宣傳區塊開關/位置/換圖）｜卡片｜位置｜業務照片

資料流：匯入 Excel → main 回原始列 → `mapExcelRows` 驗證 → store 建立 `DmDocument` → 版型元件渲染預覽 → html-to-image 對同一 DOM 截圖輸出（所見即所得）。

## 關鍵決策（勿隨意更動）

- **DM 尺寸**：畫布固定為背景圖原始尺寸 1241×2306（`weekly-deal/theme.ts` 的 `WEEKLY_DEAL_WIDTH/HEIGHT`），輸出跟隨此寬高；PNG 為 2x，PDF 等尺寸單頁
- **DM 背景（美編成圖）**：整張 `物件派報-去格子.png`（存於 `src/assets/weekly-deal/bg.png`）鋪滿畫布，卡片以 3 欄網格疊在中間格紋區；排列由 `DmDocument.arrangement`（x=左右間距、y=起始高度、gap=卡片間距）控制，側欄「位置」面板調整，預設與夾住範圍在 `src/domain/arrangement.ts`；卡片文字：整體 `cardConfig.fontScale`（0.7–1.4，%）＋各區塊字級 `cardConfig.fontSizes`（`CardTextKey`→px，附屬文字按預設比例跟縮），後者透過「卡片」面板的「編輯卡片文字…」視窗（`CardTextDialog`，點選示意卡片上的區塊；物件照片也是可選區塊＝調 `cardConfig.imageHeight` 顯示高度 80–400px）設定，PropertyCard 的 `onSelectText`/`selectedTextKey`（型別 `CardBlockKey`＝文字＋image）為編輯模式選用 props；預覽支援 Ctrl+滾輪縮放（非 passive wheel 監聽，React 預設 passive 擋不掉瀏覽器縮放）；promo 區塊（指定代尋開發）用 `promo-search.png`（即 `桃紅.png`，col-span-2）為內建預設圖，使用者可從素材庫 `promos` 分類換圖（`PromoBlock.imageDataUrl`，null＝用預設圖），設定在「匯入」面板的 `features/promo/PromoSettings.tsx`。標題/副標/頁尾文字已烙印在圖上——store 的 `updateTitle`/`updateSubtitle`/`updateFooter` 與 `DmHeader`/`DmFooter` 元件目前無 UI 使用（原「編輯」面板已刪除，卡片內容編輯移入「匯入」面板的物件清單）
- **圖片對應**：依 Excel「檔名」欄（如 `01_1044784`）比對資料夾內同名圖檔（去副檔名、不分大小寫，限 jpg/jpeg/png/webp）；圖片以 **data URL** 傳給 renderer（避開 file:// CSP 問題），缺圖用 `src/assets/placeholder.ts`
- **卡片編號**：取「檔名」欄底線前綴（promo 區塊佔位時編號跳號，與 dm.png 版面一致）
- **DmBlock** 是 discriminated union（`kind` 欄位）；新增區塊種類＝加新 kind，不改既有 union 成員
- 卡片元素顯示由 `DmDocument.cardConfig` 開關（側欄「卡片」面板）；房/廳/衛預設關閉，名稱/照片/現價為必要元素不可關
- Excel 欄位辨識容忍變體（如「物件件型態」），見 `excel-mapper.ts` 的 `COLUMN_MATCHERS`
- **業務照片（自由圖片圖層）**：`DmDocument.photos: DmPhoto[]`（畫布座標 x/y/width/height＋`crop` 顯示區域，相對原圖比例 0–1）。純渲染在 `src/templates/DmPhotoLayer.tsx`（各版型共用，疊在卡片之上）；互動在 `src/features/preview/PhotoEditLayer.tsx`——放在 canvasRef **之外**的覆蓋層（輸出不會拍到選取框/控點），點選出現選取框＋四角控點拖曳縮放（**等比**，`dragBoxAspect`；`DmPhoto` 存 naturalWidth/Height，`updatePhotoCrop` 會依裁切內容比例自動調框高——顯示內容永不變形）、**雙擊照片**或右鍵選單的「編輯顯示區域」開啟 `PhotoCropDialog` 裁切視窗（整張圖等比縮進視窗不出捲軸、顯示尺寸用 ResizeObserver 量測）；右鍵選單另有移層與刪除，也可按 **Delete** 快捷刪除選取照片、**方向鍵**微調位置＝`nudgePhoto`（Shift 為 10px）；**圖層＝photos 陣列順序**（越後面越上層），右鍵選單可移層、側欄面板有圖層清單（`agent-photos/PhotoLayerList.tsx`，換圖/上移/下移/刪除；換圖走 `PhotoReplaceDialog`＋store 的 `replacePhotoImage`（純函式 `withReplacedImage`：**保留位置與寬度**，框高依新圖比例重算、裁切重設為整張，方便比較不同人像）；**點擊列＝`revealPhoto`**：設定 `selectedPhotoId` 並遞增 `photoRevealNonce`，PreviewPane 監看此 nonce 平滑捲動到該照片。選取狀態放 store 才能與側欄同步；PhotoEditLayer 的「點外面取消選取」會放行 `[data-photo-layer-item]`），store 的 `movePhotoLayer`；選單與彈窗須 portal 到 body（編輯層在 scale transform 內，fixed 定位會失準）。側欄「業務照片」面板（features/agent-photos/）列出素材庫 `agents` 分類、點擊插入。純函式（`createPhoto`/`clampPhotoBox`/`clampCrop`/`dragBox`）在 `src/domain/photo.ts`
- **素材庫**：可重複使用素材（業務照片）存於**使用者自選資料夾**（路徑記在 userData/settings.json），依分類放子資料夾（`agents/`、`promos/`）；匯入素材時複製進素材庫，**支援複選**（`importAsset` 走系統選檔視窗）與**從檔案總管拖曳落檔**（`importAssetFiles`：Electron 32 起 `File.path` 已移除，renderer 用 FileReader 讀成 base64 再交給 main 寫檔）。共用邏輯在 `src/features/assets/`（`use-asset-library` 讀取＋匯入、`AssetDropZone`/`use-asset-drop` 拖曳區、`asset-files` 讀檔）；`src/main.tsx` 在 window 層攔掉 dragover/drop 預設行為，否則拖到接收區以外會讓 Electron 導航到該檔案。新素材分類＝在 `ipc-types.ts` 的 `AssetCategory` 加成員＋`assets.ts` 的 `CATEGORY_DIRS` 加對應資料夾
- **業務照片**：DM footer 右下顯示業務照片（`footer.agentPhotoDataUrl`，null 時用內建 `src/assets/CEO.png`，以 `?inline` 打包成 data URL）

## 慣例

- Immutable 更新（spread，不用 immer、不就地修改）
- 邊界驗證：Excel 列過 zod；IPC handler 驗證輸入形狀
- 小檔案、依 feature 組織；純邏輯放 domain/shared 以便測試
- 測試放 `__tests__/`，環境為 node（不測 React 元件）；改動 domain/shared/store 邏輯時先寫測試
- UI 文案為繁體中文
