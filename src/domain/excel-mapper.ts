import { z } from 'zod'
import type { ParsedExcel, Property, RowError } from './types'
import type { RawExcelRow } from '@/shared/ipc-types'

/** Excel 欄位辨識：header 文字 → 欄位。exact 為完全相符，includes 為包含即可（容忍「物件件型態」等變體） */
const COLUMN_MATCHERS: { field: ColumnField; exact?: string[]; includes?: string[] }[] = [
  { field: 'fileKey', exact: ['檔名'] },
  { field: 'code', includes: ['物件編號'] },
  { field: 'name', includes: ['物件名稱'] },
  { field: 'address', includes: ['地址'] },
  { field: 'priceOld', includes: ['原開價'] },
  { field: 'priceNew', includes: ['新開價'] },
  { field: 'sizePing', includes: ['建物登記'] },
  { field: 'propertyType', includes: ['型態'] },
  { field: 'rooms', exact: ['房'] },
  { field: 'livingRooms', exact: ['廳'] },
  { field: 'bathrooms', exact: ['衛'] }
]

type ColumnField =
  | 'fileKey'
  | 'code'
  | 'name'
  | 'address'
  | 'priceOld'
  | 'priceNew'
  | 'sizePing'
  | 'propertyType'
  | 'rooms'
  | 'livingRooms'
  | 'bathrooms'

const REQUIRED_FIELDS: ColumnField[] = [
  'fileKey',
  'code',
  'name',
  'address',
  'priceOld',
  'priceNew',
  'sizePing',
  'propertyType'
]

const FIELD_LABELS: Record<ColumnField, string> = {
  fileKey: '檔名',
  code: '物件編號',
  name: '物件名稱',
  address: '詳細地址',
  priceOld: '原開價',
  priceNew: '新開價',
  sizePing: '建物登記',
  propertyType: '型態',
  rooms: '房',
  livingRooms: '廳',
  bathrooms: '衛'
}

const requiredText = (label: string) =>
  z.preprocess(
    (value) => (value == null ? '' : String(value).trim()),
    z.string().min(1, { message: `${label}不可為空` })
  )

const requiredNumber = (label: string) =>
  z.coerce.number({ invalid_type_error: `${label}必須是數字` }).positive({ message: `${label}必須大於 0` })

const optionalCount = z
  .union([z.null(), z.undefined(), z.literal(''), z.coerce.number().int().nonnegative()])
  .transform((v) => (typeof v === 'number' ? v : null))

const rowSchema = z.object({
  fileKey: requiredText('檔名'),
  code: requiredText('物件編號'),
  name: requiredText('物件名稱'),
  address: requiredText('詳細地址'),
  priceOld: requiredNumber('原開價'),
  priceNew: requiredNumber('新開價'),
  sizePing: requiredNumber('建物登記坪數'),
  propertyType: requiredText('型態'),
  rooms: optionalCount,
  livingRooms: optionalCount,
  bathrooms: optionalCount
})

export function resolveColumnIndexes(
  header: (string | number | null)[]
): Partial<Record<ColumnField, number>> {
  const normalized = header.map((cell) => (cell == null ? '' : String(cell).trim()))
  const indexes: Partial<Record<ColumnField, number>> = {}
  for (const matcher of COLUMN_MATCHERS) {
    const index = normalized.findIndex((text) => {
      if (text === '') return false
      if (matcher.exact?.includes(text)) return true
      return matcher.includes?.some((part) => text.includes(part)) ?? false
    })
    if (index >= 0) indexes[matcher.field] = index
  }
  return indexes
}

/** 從 fileKey 取顯示編號：底線前綴（01_1044784 → 01），否則用序號補零 */
export function displayNoFromFileKey(fileKey: string, fallbackIndex: number): string {
  const prefix = fileKey.split('_')[0]?.trim()
  if (prefix && /^\d+$/.test(prefix)) return prefix.padStart(2, '0')
  return String(fallbackIndex + 1).padStart(2, '0')
}

const isEmptyRow = (cells: (string | number | null)[]): boolean =>
  cells.every((cell) => cell == null || String(cell).trim() === '')

/** 將 main process 讀出的原始列驗證並轉成 Property；壞列記入 errors（列號＋原因） */
export function mapExcelRows(
  header: (string | number | null)[],
  rows: RawExcelRow[]
): ParsedExcel {
  const indexes = resolveColumnIndexes(header)
  const missing = REQUIRED_FIELDS.filter((field) => indexes[field] === undefined)
  if (missing.length > 0) {
    return {
      properties: [],
      errors: [
        {
          rowNumber: 1,
          message: `找不到必要欄位：${missing.map((field) => FIELD_LABELS[field]).join('、')}`
        }
      ]
    }
  }

  const properties: Property[] = []
  const errors: RowError[] = []

  for (const row of rows) {
    if (isEmptyRow(row.cells)) continue
    const pick = (field: ColumnField) => {
      const index = indexes[field]
      return index === undefined ? null : (row.cells[index] ?? null)
    }
    const parsed = rowSchema.safeParse({
      fileKey: pick('fileKey'),
      code: pick('code'),
      name: pick('name'),
      address: pick('address'),
      priceOld: pick('priceOld'),
      priceNew: pick('priceNew'),
      sizePing: pick('sizePing'),
      propertyType: pick('propertyType'),
      rooms: pick('rooms'),
      livingRooms: pick('livingRooms'),
      bathrooms: pick('bathrooms')
    })
    if (!parsed.success) {
      const message = parsed.error.issues.map((issue) => issue.message).join('；')
      errors.push({ rowNumber: row.rowNumber, message })
      continue
    }
    properties.push({
      ...parsed.data,
      displayNo: displayNoFromFileKey(parsed.data.fileKey, properties.length),
      imageDataUrl: null
    })
  }

  return { properties, errors }
}
