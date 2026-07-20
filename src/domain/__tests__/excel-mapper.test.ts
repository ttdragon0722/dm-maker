import { describe, expect, it } from 'vitest'
import { displayNoFromFileKey, mapExcelRows, resolveColumnIndexes } from '../excel-mapper'
import type { RawExcelRow } from '@/shared/ipc-types'

const HEADER = [
  '檔名',
  '物件編號',
  '物件名稱',
  '詳細地址',
  '原開價',
  '新開價',
  '建物登記',
  '物件件型態',
  '房',
  '廳',
  '衛',
  null
]

const validRow = (rowNumber: number, overrides: Partial<Record<number, string | number | null>> = {}): RawExcelRow => {
  const cells: (string | number | null)[] = [
    '01_1044784',
    '1044784',
    '十期中國醫首選三房雙車',
    '北屯區樹孝路',
    1842,
    '1799',
    '58.959',
    '大樓',
    '3',
    '2',
    '2',
    null
  ]
  for (const [index, value] of Object.entries(overrides)) cells[Number(index)] = value ?? null
  return { rowNumber, cells }
}

describe('resolveColumnIndexes', () => {
  it('辨識所有欄位（含「物件件型態」變體與空白）', () => {
    const indexes = resolveColumnIndexes(HEADER)
    expect(indexes).toEqual({
      fileKey: 0,
      code: 1,
      name: 2,
      address: 3,
      priceOld: 4,
      priceNew: 5,
      sizePing: 6,
      propertyType: 7,
      rooms: 8,
      livingRooms: 9,
      bathrooms: 10
    })
  })
})

describe('displayNoFromFileKey', () => {
  it('取底線前綴並補零', () => {
    expect(displayNoFromFileKey('01_1044784', 5)).toBe('01')
    expect(displayNoFromFileKey('7_x', 0)).toBe('07')
  })

  it('無數字前綴時用序號', () => {
    expect(displayNoFromFileKey('abc', 2)).toBe('03')
  })
})

describe('mapExcelRows', () => {
  it('解析正常列（字串數字轉型）', () => {
    const { properties, errors } = mapExcelRows(HEADER, [validRow(2)])
    expect(errors).toHaveLength(0)
    expect(properties).toHaveLength(1)
    const p = properties[0]
    expect(p.fileKey).toBe('01_1044784')
    expect(p.displayNo).toBe('01')
    expect(p.priceOld).toBe(1842)
    expect(p.priceNew).toBe(1799)
    expect(p.sizePing).toBeCloseTo(58.959)
    expect(p.rooms).toBe(3)
    expect(p.imageDataUrl).toBeNull()
  })

  it('略過完全空白列', () => {
    const empty: RawExcelRow = { rowNumber: 9, cells: Array(12).fill(null) }
    const { properties, errors } = mapExcelRows(HEADER, [validRow(2), empty])
    expect(properties).toHaveLength(1)
    expect(errors).toHaveLength(0)
  })

  it('壞列回報列號與原因，其餘照常匯入', () => {
    const bad = validRow(3, { 2: null, 5: '不是數字' })
    const { properties, errors } = mapExcelRows(HEADER, [validRow(2), bad, validRow(4)])
    expect(properties).toHaveLength(2)
    expect(errors).toHaveLength(1)
    expect(errors[0].rowNumber).toBe(3)
    expect(errors[0].message).toContain('物件名稱')
  })

  it('房廳衛可為空 → null', () => {
    const { properties } = mapExcelRows(HEADER, [validRow(2, { 8: null, 9: '', 10: null })])
    expect(properties[0].rooms).toBeNull()
    expect(properties[0].livingRooms).toBeNull()
    expect(properties[0].bathrooms).toBeNull()
  })

  it('缺必要欄位時整批失敗並列出欄位', () => {
    const { properties, errors } = mapExcelRows(['A', 'B'], [validRow(2)])
    expect(properties).toHaveLength(0)
    expect(errors[0].message).toContain('檔名')
  })
})
