import { app, ipcMain } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { IPC_CHANNELS, type AppSettings } from '../../../src/shared/ipc-types'

const DEFAULT_SETTINGS: AppSettings = { assetsLibraryDir: null }

const settingsFilePath = (): string => join(app.getPath('userData'), 'settings.json')

/** 從未知 JSON 取出合法的設定欄位，其餘丟棄 */
function sanitizeSettings(raw: unknown): AppSettings {
  if (typeof raw !== 'object' || raw == null) return { ...DEFAULT_SETTINGS }
  const record = raw as Record<string, unknown>
  return {
    assetsLibraryDir:
      typeof record.assetsLibraryDir === 'string' ? record.assetsLibraryDir : null
  }
}

export async function readSettings(): Promise<AppSettings> {
  try {
    const raw = await readFile(settingsFilePath(), 'utf-8')
    return sanitizeSettings(JSON.parse(raw))
  } catch {
    // 檔案不存在或損毀時回預設值（首次啟動屬正常情況）
    return { ...DEFAULT_SETTINGS }
  }
}

export async function saveSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  const current = await readSettings()
  const next = sanitizeSettings({ ...current, ...patch })
  await writeFile(settingsFilePath(), JSON.stringify(next, null, 2), 'utf-8')
  return next
}

export function registerSettingsIpc(): void {
  ipcMain.handle(IPC_CHANNELS.getSettings, (): Promise<AppSettings> => readSettings())

  ipcMain.handle(
    IPC_CHANNELS.updateSettings,
    async (_event, patch: unknown): Promise<AppSettings> => {
      if (typeof patch !== 'object' || patch == null) return readSettings()
      return saveSettings(patch as Partial<AppSettings>)
    }
  )
}
