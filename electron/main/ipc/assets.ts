import { dialog, ipcMain } from 'electron'
import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import {
  IPC_CHANNELS,
  type AssetCategory,
  type AssetFilePayload,
  type AssetItem,
  type ImportAssetResult,
  type ListAssetsResult,
  type PickAssetsLibraryDirResult
} from '../../../src/shared/ipc-types'
import { mimeTypeForFileName } from '../../../src/shared/image-match'
import { readSettings, saveSettings } from './settings'

/** 素材分類 → 素材庫子資料夾名稱（白名單，同時擋掉路徑跳脫） */
const CATEGORY_DIRS: Record<AssetCategory, string> = {
  agents: 'agents',
  promos: 'promos'
}

/** 單一素材檔大小上限（20 MB），擋掉誤拖進來的巨大檔案 */
const MAX_ASSET_BYTES = 20 * 1024 * 1024

const isAssetCategory = (value: unknown): value is AssetCategory =>
  typeof value === 'string' && value in CATEGORY_DIRS

const categoryDir = (libraryDir: string, category: AssetCategory): string =>
  join(libraryDir, CATEGORY_DIRS[category])

async function toAssetItem(dir: string, fileName: string): Promise<AssetItem | null> {
  const mime = mimeTypeForFileName(fileName)
  if (!mime) return null
  try {
    const buffer = await readFile(join(dir, fileName))
    return { fileName, dataUrl: `data:${mime};base64,${buffer.toString('base64')}` }
  } catch (error) {
    console.error(`[assets] 讀取素材失敗：${fileName}`, error)
    return null
  }
}

/** 避免覆蓋既有素材：同名時在檔名加時間戳 */
async function resolveTargetName(dir: string, fileName: string): Promise<string> {
  const existing = new Set(await readdir(dir))
  if (!existing.has(fileName)) return fileName
  const ext = extname(fileName)
  const stem = fileName.slice(0, fileName.length - ext.length)
  return `${stem}-${Date.now().toString(36)}${ext}`
}

/** 取得可寫入的分類資料夾；素材庫未設定時回傳錯誤訊息 */
async function prepareCategoryDir(
  category: AssetCategory
): Promise<{ dir: string } | { error: string }> {
  const settings = await readSettings()
  if (!settings.assetsLibraryDir) {
    return { error: '尚未設定素材庫資料夾，請先到「設定」頁選擇' }
  }
  const dir = categoryDir(settings.assetsLibraryDir, category)
  await mkdir(dir, { recursive: true })
  return { dir }
}

/** 逐一寫入素材庫；不支援的格式列入 skipped 而非整批失敗 */
async function collectImported(
  dir: string,
  sources: { fileName: string; write: (targetPath: string) => Promise<void> }[]
): Promise<ImportAssetResult> {
  const assets: AssetItem[] = []
  const skipped: string[] = []

  for (const source of sources) {
    const fileName = basename(source.fileName)
    if (!mimeTypeForFileName(fileName)) {
      skipped.push(`${fileName}（不支援的格式）`)
      continue
    }
    try {
      const targetName = await resolveTargetName(dir, fileName)
      await source.write(join(dir, targetName))
      const asset = await toAssetItem(dir, targetName)
      if (asset) assets.push(asset)
      else skipped.push(`${fileName}（讀取失敗）`)
    } catch (error) {
      console.error(`[assets] 寫入素材失敗：${fileName}`, error)
      skipped.push(`${fileName}（寫入失敗）`)
    }
  }

  if (assets.length === 0) {
    return { canceled: false, error: `沒有匯入任何圖片：${skipped.join('、') || '無可用檔案'}` }
  }
  return { canceled: false, assets, skipped }
}

async function importAssetFile(category: AssetCategory): Promise<ImportAssetResult> {
  const prepared = await prepareCategoryDir(category)
  if ('error' in prepared) return { canceled: false, error: prepared.error }

  const picked = await dialog.showOpenDialog({
    title: '選擇要匯入的圖片（可複選）',
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: '圖片', extensions: ['jpg', 'jpeg', 'png', 'webp'] }]
  })
  if (picked.canceled || picked.filePaths.length === 0) return { canceled: true }

  return collectImported(
    prepared.dir,
    picked.filePaths.map((sourcePath) => ({
      fileName: basename(sourcePath),
      write: (targetPath: string) => copyFile(sourcePath, targetPath)
    }))
  )
}

const isAssetFilePayload = (value: unknown): value is AssetFilePayload =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as AssetFilePayload).fileName === 'string' &&
  typeof (value as AssetFilePayload).dataBase64 === 'string'

/** 拖曳進來的檔案：renderer 已讀成 base64，這裡驗證後寫入素材庫 */
async function importAssetPayloads(
  category: AssetCategory,
  files: AssetFilePayload[]
): Promise<ImportAssetResult> {
  const prepared = await prepareCategoryDir(category)
  if ('error' in prepared) return { canceled: false, error: prepared.error }

  const skipped: string[] = []
  const sources: { fileName: string; write: (targetPath: string) => Promise<void> }[] = []
  for (const file of files) {
    const buffer = Buffer.from(file.dataBase64, 'base64')
    if (buffer.byteLength === 0) {
      skipped.push(`${basename(file.fileName)}（檔案是空的）`)
      continue
    }
    if (buffer.byteLength > MAX_ASSET_BYTES) {
      skipped.push(`${basename(file.fileName)}（超過 20MB）`)
      continue
    }
    sources.push({
      fileName: file.fileName,
      write: (targetPath: string) => writeFile(targetPath, buffer)
    })
  }

  const result = await collectImported(prepared.dir, sources)
  if (result.canceled || 'error' in result) {
    return skipped.length > 0
      ? { canceled: false, error: `沒有匯入任何圖片：${skipped.join('、')}` }
      : result
  }
  return { ...result, skipped: [...skipped, ...result.skipped] }
}

async function listAssetFiles(category: AssetCategory): Promise<AssetItem[]> {
  const settings = await readSettings()
  if (!settings.assetsLibraryDir) return []

  const dir = categoryDir(settings.assetsLibraryDir, category)
  let fileNames: string[]
  try {
    fileNames = await readdir(dir)
  } catch {
    // 子資料夾尚未建立（還沒匯入過此分類的素材）
    return []
  }

  const items = await Promise.all(
    fileNames.sort().map((fileName) => toAssetItem(dir, fileName))
  )
  return items.filter((item): item is AssetItem => item !== null)
}

export function registerAssetsIpc(): void {
  ipcMain.handle(
    IPC_CHANNELS.pickAssetsLibraryDir,
    async (): Promise<PickAssetsLibraryDirResult> => {
      const picked = await dialog.showOpenDialog({
        title: '選擇素材庫資料夾',
        properties: ['openDirectory', 'createDirectory']
      })
      if (picked.canceled || picked.filePaths.length === 0) return { canceled: true }

      const dir = picked.filePaths[0]
      try {
        await saveSettings({ assetsLibraryDir: dir })
        return { canceled: false, dir }
      } catch (error) {
        console.error('[assets] 儲存素材庫設定失敗', error)
        return {
          canceled: false,
          error: `儲存設定失敗：${error instanceof Error ? error.message : String(error)}`
        }
      }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.importAsset,
    async (_event, category: unknown): Promise<ImportAssetResult> => {
      if (!isAssetCategory(category)) return { canceled: false, error: '無效的素材分類' }
      try {
        return await importAssetFile(category)
      } catch (error) {
        console.error('[assets] 匯入素材失敗', error)
        return {
          canceled: false,
          error: `匯入素材失敗：${error instanceof Error ? error.message : String(error)}`
        }
      }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.importAssetFiles,
    async (_event, category: unknown, files: unknown): Promise<ImportAssetResult> => {
      if (!isAssetCategory(category)) return { canceled: false, error: '無效的素材分類' }
      if (!Array.isArray(files) || !files.every(isAssetFilePayload)) {
        return { canceled: false, error: '無效的檔案資料' }
      }
      if (files.length === 0) return { canceled: true }
      try {
        return await importAssetPayloads(category, files)
      } catch (error) {
        console.error('[assets] 匯入拖曳素材失敗', error)
        return {
          canceled: false,
          error: `匯入素材失敗：${error instanceof Error ? error.message : String(error)}`
        }
      }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.listAssets,
    async (_event, category: unknown): Promise<ListAssetsResult> => {
      if (!isAssetCategory(category)) return { ok: false, error: '無效的素材分類' }
      try {
        return { ok: true, assets: await listAssetFiles(category) }
      } catch (error) {
        console.error('[assets] 讀取素材庫失敗', error)
        return {
          ok: false,
          error: `讀取素材庫失敗：${error instanceof Error ? error.message : String(error)}`
        }
      }
    }
  )
}
