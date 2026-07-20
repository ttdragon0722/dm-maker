import type { DmArrangement } from './types'

/** 卡片區排列設定（畫布座標 px）的預設值與調整範圍 */

/** 預設起點避開背景圖上方黃色波浪標題（依 物件派報-去格子.png 量測）；gap 為卡片間距 */
export const DEFAULT_ARRANGEMENT: DmArrangement = { x: 40, y: 390, gap: 20 }

/** x 為卡片區距畫布左右邊緣的間距（兩側對稱，越大卡片區越窄） */
export const ARRANGEMENT_LIMITS = {
  x: { min: 0, max: 300 },
  y: { min: 0, max: 2000 },
  gap: { min: 0, max: 80 }
} as const

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(Math.round(value), min), max)

export function clampArrangement(arrangement: DmArrangement): DmArrangement {
  return {
    x: clamp(arrangement.x, ARRANGEMENT_LIMITS.x.min, ARRANGEMENT_LIMITS.x.max),
    y: clamp(arrangement.y, ARRANGEMENT_LIMITS.y.min, ARRANGEMENT_LIMITS.y.max),
    gap: clamp(arrangement.gap, ARRANGEMENT_LIMITS.gap.min, ARRANGEMENT_LIMITS.gap.max)
  }
}
