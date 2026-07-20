/** 圖片檔名比對：依 Excel「檔名」欄對應資料夾內的圖片檔（純函式，main 與測試共用） */

export const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const

const normalizeKey = (value: string): string => value.trim().toLowerCase()

const splitFileName = (fileName: string): { base: string; ext: string } => {
  const dotIndex = fileName.lastIndexOf('.')
  if (dotIndex <= 0) return { base: fileName, ext: '' }
  return {
    base: fileName.slice(0, dotIndex),
    ext: fileName.slice(dotIndex + 1).toLowerCase()
  }
}

/**
 * 回傳 fileKey → 檔名 的對應表（不含路徑）。
 * 比對規則：去除副檔名後，不分大小寫完全相符；副檔名限 IMAGE_EXTENSIONS。
 * 同一 key 有多個候選時，依 IMAGE_EXTENSIONS 順序取第一個。
 */
export function matchImageFiles(
  fileKeys: readonly string[],
  fileNames: readonly string[]
): Record<string, string> {
  const candidates = new Map<string, { fileName: string; ext: string }[]>()

  for (const fileName of fileNames) {
    const { base, ext } = splitFileName(fileName)
    if (!(IMAGE_EXTENSIONS as readonly string[]).includes(ext)) continue
    const key = normalizeKey(base)
    const list = candidates.get(key) ?? []
    candidates.set(key, [...list, { fileName, ext }])
  }

  const result: Record<string, string> = {}
  for (const fileKey of fileKeys) {
    const list = candidates.get(normalizeKey(fileKey))
    if (!list || list.length === 0) continue
    const sorted = [...list].sort(
      (a, b) =>
        (IMAGE_EXTENSIONS as readonly string[]).indexOf(a.ext) -
        (IMAGE_EXTENSIONS as readonly string[]).indexOf(b.ext)
    )
    result[fileKey] = sorted[0].fileName
  }
  return result
}

export const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp'
}

export function mimeTypeForFileName(fileName: string): string | null {
  const { ext } = splitFileName(fileName)
  return MIME_BY_EXTENSION[ext] ?? null
}
