import { dialog, ipcMain } from 'electron'
import { writeFile } from 'node:fs/promises'
import { IPC_CHANNELS, type SaveFileRequest, type SaveFileResult } from '../../../src/shared/ipc-types'

const isValidRequest = (req: unknown): req is SaveFileRequest => {
  if (typeof req !== 'object' || req == null) return false
  const r = req as Record<string, unknown>
  return (
    typeof r.defaultFileName === 'string' &&
    typeof r.filterName === 'string' &&
    Array.isArray(r.extensions) &&
    r.extensions.every((ext) => typeof ext === 'string') &&
    typeof r.dataBase64 === 'string'
  )
}

export function registerExportIpc(): void {
  ipcMain.handle(
    IPC_CHANNELS.saveFile,
    async (_event, req: unknown): Promise<SaveFileResult> => {
      if (!isValidRequest(req)) return { canceled: false, error: '無效的存檔要求' }

      const picked = await dialog.showSaveDialog({
        title: '儲存檔案',
        defaultPath: req.defaultFileName,
        filters: [{ name: req.filterName, extensions: req.extensions }]
      })
      if (picked.canceled || !picked.filePath) return { canceled: true }

      try {
        await writeFile(picked.filePath, Buffer.from(req.dataBase64, 'base64'))
        return { canceled: false, filePath: picked.filePath }
      } catch (error) {
        console.error('[file:save] 寫檔失敗', error)
        return {
          canceled: false,
          error: `存檔失敗：${error instanceof Error ? error.message : String(error)}`
        }
      }
    }
  )
}
