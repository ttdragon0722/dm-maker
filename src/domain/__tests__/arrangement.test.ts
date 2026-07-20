import { describe, expect, it } from 'vitest'
import { ARRANGEMENT_LIMITS, clampArrangement, DEFAULT_ARRANGEMENT } from '../arrangement'

describe('arrangement', () => {
  it('預設排列設定在調整範圍內', () => {
    expect(clampArrangement(DEFAULT_ARRANGEMENT)).toEqual(DEFAULT_ARRANGEMENT)
  })

  it('clampArrangement 夾住超出範圍的值並四捨五入', () => {
    expect(clampArrangement({ x: -10, y: 99999, gap: 500 })).toEqual({
      x: ARRANGEMENT_LIMITS.x.min,
      y: ARRANGEMENT_LIMITS.y.max,
      gap: ARRANGEMENT_LIMITS.gap.max
    })
    expect(clampArrangement({ x: 40.6, y: 389.4, gap: 19.5 })).toEqual({ x: 41, y: 389, gap: 20 })
  })

  it('clampArrangement 回傳新物件，不改動輸入（不可變）', () => {
    const input = { x: 700, y: 100, gap: 20 }
    const result = clampArrangement(input)
    expect(input).toEqual({ x: 700, y: 100, gap: 20 })
    expect(result).not.toBe(input)
  })
})
