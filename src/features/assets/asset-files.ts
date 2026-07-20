import type { AssetFilePayload } from '@/shared/ipc-types'

/** 素材庫接受的圖片副檔名（與 main 端 mimeTypeForFileName 白名單一致） */
export const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const

const extensionOf = (fileName: string): string => {
  const dot = fileName.lastIndexOf('.')
  return dot >= 0 ? fileName.slice(dot + 1).toLowerCase() : ''
}

export const isSupportedImageFile = (file: File): boolean =>
  (IMAGE_EXTENSIONS as readonly string[]).includes(extensionOf(file.name))

/** 讀成 base64（不含 data URL 前綴）。Electron 32 起 File.path 已移除，
 *  拖曳進來的檔案只能靠位元組送進 main 寫入素材庫 */
function readAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result
      if (typeof result !== 'string') {
        reject(new Error(`讀取檔案失敗：${file.name}`))
        return
      }
      const comma = result.indexOf(',')
      resolve(comma >= 0 ? result.slice(comma + 1) : '')
    }
    reader.onerror = () => reject(reader.error ?? new Error(`讀取檔案失敗：${file.name}`))
    reader.readAsDataURL(file)
  })
}

export interface ReadFilesOutcome {
  payloads: AssetFilePayload[]
  /** 被略過的檔案說明（格式不符或讀取失敗） */
  rejected: string[]
}

/** 過濾出支援的圖片並讀成可傳給 main 的 payload */
export async function readImageFiles(files: File[]): Promise<ReadFilesOutcome> {
  const payloads: AssetFilePayload[] = []
  const rejected: string[] = []

  for (const file of files) {
    if (!isSupportedImageFile(file)) {
      rejected.push(`${file.name}（不支援的格式）`)
      continue
    }
    try {
      payloads.push({ fileName: file.name, dataBase64: await readAsBase64(file) })
    } catch (error) {
      rejected.push(`${file.name}（${error instanceof Error ? error.message : String(error)}）`)
    }
  }

  return { payloads, rejected }
}
