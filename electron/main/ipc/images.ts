import { dialog, ipcMain } from 'electron'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { IPC_CHANNELS, type ImagesPickResult } from '../../../src/shared/ipc-types'
import { matchImageFiles, mimeTypeForFileName } from '../../../src/shared/image-match'

async function loadMatchedImages(dir: string, fileKeys: string[]): Promise<Record<string, string>> {
  const fileNames = await readdir(dir)
  const matched = matchImageFiles(fileKeys, fileNames)

  const entries = await Promise.all(
    Object.entries(matched).map(async ([fileKey, fileName]): Promise<[string, string] | null> => {
      const mime = mimeTypeForFileName(fileName)
      if (!mime) return null
      try {
        const buffer = await readFile(join(dir, fileName))
        return [fileKey, `data:${mime};base64,${buffer.toString('base64')}`]
      } catch (error) {
        console.error(`[images] 讀取圖片失敗：${fileName}`, error)
        return null
      }
    })
  )

  return Object.fromEntries(entries.filter((entry): entry is [string, string] => entry !== null))
}

export function registerImagesIpc(): void {
  ipcMain.handle(
    IPC_CHANNELS.pickImagesFolder,
    async (_event, fileKeys: string[]): Promise<ImagesPickResult> => {
      if (!Array.isArray(fileKeys) || fileKeys.some((key) => typeof key !== 'string')) {
        return { canceled: false, error: '無效的檔名清單' }
      }
      const picked = await dialog.showOpenDialog({
        title: '選擇圖片資料夾',
        properties: ['openDirectory']
      })
      if (picked.canceled || picked.filePaths.length === 0) return { canceled: true }

      const dir = picked.filePaths[0]
      try {
        const images = await loadMatchedImages(dir, fileKeys)
        return { canceled: false, dir, images }
      } catch (error) {
        console.error('[images] 掃描資料夾失敗', error)
        return {
          canceled: false,
          error: `讀取圖片資料夾失敗：${error instanceof Error ? error.message : String(error)}`
        }
      }
    }
  )
}
