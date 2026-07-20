import { dialog, ipcMain } from 'electron'
import ExcelJS from 'exceljs'
import { IPC_CHANNELS, type ExcelReadResult, type RawExcelRow } from '../../../src/shared/ipc-types'

/** exceljs 儲存格值統一轉成 string | number | null（公式取結果、富文字取純文字） */
function toPlainValue(value: ExcelJS.CellValue): string | number | null {
  if (value == null) return null
  if (typeof value === 'string' || typeof value === 'number') return value
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE'
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  if (typeof value === 'object') {
    if ('richText' in value) return value.richText.map((part) => part.text).join('')
    if ('result' in value) return toPlainValue(value.result as ExcelJS.CellValue)
    if ('text' in value && typeof value.text === 'string') return value.text
    if ('error' in value) return null
  }
  return String(value)
}

async function readExcel(filePath: string): Promise<ExcelReadResult> {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.readFile(filePath)
  const worksheet = workbook.worksheets[0]
  if (!worksheet) return { canceled: false, error: '這個 Excel 檔案沒有任何工作表' }

  let header: (string | number | null)[] = []
  const rows: RawExcelRow[] = []
  worksheet.eachRow((row, rowNumber) => {
    const cells: (string | number | null)[] = []
    // eachCell 預設略過空格，改用固定欄數走訪保持欄位對齊
    for (let col = 1; col <= worksheet.columnCount; col++) {
      cells.push(toPlainValue(row.getCell(col).value))
    }
    if (rowNumber === 1) header = cells
    else rows.push({ rowNumber, cells })
  })

  if (header.length === 0) return { canceled: false, error: '讀不到標題列（第 1 列）' }
  return { canceled: false, filePath, sheetName: worksheet.name, header, rows }
}

export function registerExcelIpc(): void {
  ipcMain.handle(IPC_CHANNELS.importExcel, async (): Promise<ExcelReadResult> => {
    const picked = await dialog.showOpenDialog({
      title: '選擇案源 Excel 檔案',
      properties: ['openFile'],
      filters: [{ name: 'Excel 檔案', extensions: ['xlsx'] }]
    })
    if (picked.canceled || picked.filePaths.length === 0) return { canceled: true }

    try {
      return await readExcel(picked.filePaths[0])
    } catch (error) {
      console.error('[excel:import] 讀取失敗', error)
      return {
        canceled: false,
        error: `讀取 Excel 失敗：${error instanceof Error ? error.message : String(error)}`
      }
    }
  })
}
