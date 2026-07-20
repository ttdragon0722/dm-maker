# DM Maker

房仲 DM 產生工具（Windows 桌面應用）。匯入每週「新進案源」Excel，自動排版成宣傳 DM 直式長圖，一鍵輸出 PNG 或 PDF。

![流程](dm.png)

## 功能

- **匯入 Excel 案源**：讀取物件清單（檔名、物件編號、名稱、地址、原開價、新開價、坪數、型態…），逐列驗證，壞列會標示列號與原因，其餘照常匯入
- **圖片自動對應**：選擇圖片資料夾後，依 Excel「檔名」欄（如 `01_1044784`）自動比對同名圖檔（jpg / jpeg / png / webp，不分大小寫）；缺圖以內建假圖顯示並在清單標示
- **內容編輯**：主標題、副標題（含紅字強調段）、宣傳區塊（可開關／改文字／調整位置）、每張卡片的文字與價格、底部橫幅與導覽列文案，全部即時反映預覽
- **即時預覽**：VSCode 式佈局，右側大預覽區可縮放（25%–200%、符合寬度）
- **輸出**：PNG（2 倍解析度，寬 1886px）或等尺寸單頁 PDF，所見即所得

## 使用流程

1. 左側活動列切到「**匯入**」→ 點「匯入 Excel 檔案」選擇案源 xlsx
2. 點「選擇圖片資料夾」自動對應物件照片（可略過，缺圖顯示假圖）
3. 切到「**編輯**」調整標題、卡片、宣傳區塊、底部文案
4. 右上角「**輸出 PNG**」或「**輸出 PDF**」存檔

### Excel 格式

第一個工作表，第 1 列為標題列，需含以下欄位（欄位順序不限，名稱可容忍變體）：

| 欄位 | 說明 |
|---|---|
| 檔名 | 同時是對應圖片檔名，如 `01_1044784`（底線前綴作為卡片編號） |
| 物件編號 | 顯示於卡片 badge |
| 物件名稱 / 詳細地址 | 卡片標題與地址 |
| 原開價 / 新開價 | 萬元；原價顯示刪除線，新價紅色大字 |
| 建物登記 | 坪數 |
| 型態 | 大樓 / 別墅 / 透天… |
| 房 / 廳 / 衛 | 選填，目前不顯示於卡片 |

範例參考 `0703-0709新進案源.xlsx`；卡片與 DM 版式參考 `card.png`、`dm.png`。

## 開發

```bash
npm install
npm run dev          # 開發模式（HMR）
npm test             # 單元測試
npm run typecheck    # TypeScript 檢查
npm run build        # production build
npm run dist         # 打包 Windows 安裝檔（release/）
```

### 技術棧

Electron（electron-vite）＋ React 18 ＋ TypeScript ＋ Tailwind CSS v4 ＋ shadcn/ui ｜ exceljs ＋ zod ＋ zustand ｜ html-to-image ＋ pdf-lib

### 專案結構

```
electron/           主進程與 preload（IPC：讀 Excel、掃圖片資料夾、存檔）
src/
├─ shared/          main／renderer 共用契約與純函式
├─ domain/          領域模型、Excel 驗證與轉換
├─ store/           zustand 狀態（immutable）
├─ templates/       DM 版型（registry 註冊制；weekly-deal 為預設版型）
├─ features/        UI 面板（import / editor / preview / export）
└─ components/ui/   shadcn 元件
```

### 擴充

- **新版型**：在 `src/templates/` 新增資料夾實作 `DmTemplate` 介面，於 `registry.ts` 註冊
- **新區塊種類**：在 `src/domain/types.ts` 的 `DmBlock` union 新增 kind，並在版型 Layout 處理渲染
