import { useState } from 'react'
import { mapExcelRows } from '@/domain/excel-mapper'
import { useDmStore } from '@/store/dm-store'

export type ImportExcelOutcome =
  | { status: 'ok'; message: string }
  | { status: 'canceled' }
  | { status: 'error'; message: string }

/** 開啟 Excel 選檔對話框並匯入到 store；供匯入面板與 Hero 入口共用 */
export function useImportExcel() {
  const loadExcel = useDmStore((s) => s.loadExcel)
  const [busy, setBusy] = useState(false)

  const importExcel = async (): Promise<ImportExcelOutcome> => {
    setBusy(true)
    try {
      const result = await window.api.importExcel()
      if (result.canceled) return { status: 'canceled' }
      if ('error' in result) return { status: 'error', message: result.error }

      const parsed = mapExcelRows(result.header, result.rows)
      if (parsed.properties.length === 0) {
        return {
          status: 'error',
          message: parsed.errors[0]?.message
            ? `匯入失敗：${parsed.errors[0].message}`
            : '匯入失敗：檔案中沒有有效的物件資料'
        }
      }

      loadExcel(result.filePath, parsed.properties, parsed.errors)
      return {
        status: 'ok',
        message: `已匯入 ${parsed.properties.length} 筆物件（工作表：${result.sheetName}）`
      }
    } catch (error) {
      return {
        status: 'error',
        message: `匯入發生錯誤：${error instanceof Error ? error.message : String(error)}`
      }
    } finally {
      setBusy(false)
    }
  }

  return { importExcel, busy }
}
