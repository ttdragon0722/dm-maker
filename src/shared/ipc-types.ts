/** IPC 通道與資料契約：main 與 renderer 共用 */

export const IPC_CHANNELS = {
  importExcel: 'excel:import',
  pickImagesFolder: 'images:pick-folder',
  saveFile: 'file:save',
  getSettings: 'settings:get',
  updateSettings: 'settings:update',
  pickAssetsLibraryDir: 'assets:pick-library-dir',
  importAsset: 'assets:import',
  importAssetFiles: 'assets:import-files',
  listAssets: 'assets:list'
} as const

/** Excel 原始列（尚未驗證），cells 依欄位順序 */
export interface RawExcelRow {
  rowNumber: number
  cells: (string | number | null)[]
}

export type ExcelReadResult =
  | { canceled: true }
  | {
      canceled: false
      filePath: string
      sheetName: string
      header: (string | number | null)[]
      rows: RawExcelRow[]
    }
  | { canceled: false; error: string }

export type ImagesPickResult =
  | { canceled: true }
  | {
      canceled: false
      dir: string
      /** fileKey → data URL */
      images: Record<string, string>
    }
  | { canceled: false; error: string }

export interface SaveFileRequest {
  defaultFileName: string
  filterName: string
  extensions: string[]
  dataBase64: string
}

export type SaveFileResult =
  | { canceled: true }
  | { canceled: false; filePath: string }
  | { canceled: false; error: string }

/** App 設定：存於 userData/settings.json，跨專案共用 */
export interface AppSettings {
  /** 素材庫資料夾（使用者自選，可放雲端同步資料夾）；null 表示尚未設定 */
  assetsLibraryDir: string | null
}

/** 素材分類：對應素材庫資料夾下的子資料夾；新增分類＝加新成員 */
export type AssetCategory = 'agents' | 'promos'

export interface AssetItem {
  fileName: string
  dataUrl: string
}

/** 拖曳進來的檔案內容（renderer 讀成 base64 後交給 main 寫入素材庫）。
 *  Electron 32 起 File.path 已移除，無法取得來源路徑，只能傳位元組 */
export interface AssetFilePayload {
  fileName: string
  dataBase64: string
}

export type PickAssetsLibraryDirResult =
  | { canceled: true }
  | { canceled: false; dir: string }
  | { canceled: false; error: string }

/** 匯入素材（可複選）；skipped 為被略過的檔案說明（格式不符等），成功時 assets 至少一筆 */
export type ImportAssetResult =
  | { canceled: true }
  | { canceled: false; assets: AssetItem[]; skipped: string[] }
  | { canceled: false; error: string }

export type ListAssetsResult =
  | { ok: true; assets: AssetItem[] }
  | { ok: false; error: string }

/** preload 暴露給 renderer 的 API 形狀 */
export interface DmMakerApi {
  importExcel(): Promise<ExcelReadResult>
  pickImagesFolder(fileKeys: string[]): Promise<ImagesPickResult>
  saveFile(req: SaveFileRequest): Promise<SaveFileResult>
  getSettings(): Promise<AppSettings>
  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings>
  pickAssetsLibraryDir(): Promise<PickAssetsLibraryDirResult>
  importAsset(category: AssetCategory): Promise<ImportAssetResult>
  importAssetFiles(category: AssetCategory, files: AssetFilePayload[]): Promise<ImportAssetResult>
  listAssets(category: AssetCategory): Promise<ListAssetsResult>
}
