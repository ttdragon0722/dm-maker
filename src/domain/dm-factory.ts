import type {
  CardTextKey,
  DmBlock,
  DmCardConfig,
  DmDocument,
  Property,
  PromoBlock
} from './types'
import { DEFAULT_ARRANGEMENT } from './arrangement'

export const DEFAULT_TEMPLATE_ID = 'weekly-deal'

/** promo 區塊預設插入位置（第 5 格，對應 dm.png 版面） */
export const DEFAULT_PROMO_INDEX = 4

export const DEFAULT_PROMO: Omit<PromoBlock, 'id'> = {
  kind: 'promo',
  enabled: true,
  title: '指定代尋開發',
  bullets: ['指定社區・精準配對・快速成交', '您指定建案・我來幫您找！', '屋主開發・非公開物件媒合'],
  imageDataUrl: null
}

const DEFAULT_DOCUMENT_TEXT = {
  title: '每週降價專區',
  subtitle: '關注*種籽*，時時更新市場動態。',
  footer: {
    bannerLine1: '更多降價資訊',
    bannerLine2: '私訊我！！',
    sideLine1: '線上物件',
    sideLine2: '有喜歡就談！！',
    navItems: ['房屋買賣', '指定代尋', '屋主開發', '市場分析'],
    legalText: '補助號(111)中市經紀字第02018號',
    agentPhotoDataUrl: null
  }
} as const

/** 各文字區塊的預設主要字級（px），依 card.png 版式 */
export const DEFAULT_CARD_FONT_SIZES: Record<CardTextKey, number> = {
  displayNo: 24,
  code: 15,
  name: 17,
  address: 13,
  sizePing: 20,
  propertyType: 15,
  rooms: 13,
  priceOld: 19,
  priceNew: 30
}

/** 卡片元素預設顯示狀態；房/廳/衛依既有決策預設不顯示 */
export const DEFAULT_CARD_CONFIG: DmCardConfig = {
  showDisplayNo: true,
  showCode: true,
  showAddress: true,
  showSizePing: true,
  showPropertyType: true,
  showPriceOld: true,
  showRooms: false,
  showDivider: true,
  fontScale: 1,
  fontSizes: { ...DEFAULT_CARD_FONT_SIZES },
  imageHeight: 172
}

/** 物件照片顯示高度範圍（px） */
export const CARD_IMAGE_HEIGHT_LIMITS = { min: 80, max: 400 } as const

export const clampImageHeight = (height: number): number =>
  Math.min(
    Math.max(Math.round(height), CARD_IMAGE_HEIGHT_LIMITS.min),
    CARD_IMAGE_HEIGHT_LIMITS.max
  )

/** 卡片文字整體縮放倍率範圍 */
export const CARD_FONT_SCALE_LIMITS = { min: 0.7, max: 1.4 } as const

export const clampFontScale = (scale: number): number =>
  Math.min(Math.max(scale, CARD_FONT_SCALE_LIMITS.min), CARD_FONT_SCALE_LIMITS.max)

/** 單一文字區塊字級範圍（px） */
export const CARD_FONT_SIZE_LIMITS = { min: 8, max: 60 } as const

export const clampFontSize = (size: number): number =>
  Math.min(Math.max(Math.round(size), CARD_FONT_SIZE_LIMITS.min), CARD_FONT_SIZE_LIMITS.max)

let idCounter = 0
const nextId = (prefix: string): string => `${prefix}-${Date.now().toString(36)}-${idCounter++}`

export function createPropertyBlocks(properties: Property[]): DmBlock[] {
  return properties.map((property) => ({
    kind: 'property-card' as const,
    id: nextId('card'),
    property
  }))
}

/** 以匯入的物件建立 DmDocument；promo 區塊插在 DEFAULT_PROMO_INDEX（超出長度時附加於尾端） */
export function createDmDocument(properties: Property[]): DmDocument {
  const cards = createPropertyBlocks(properties)
  const promo: PromoBlock = { ...DEFAULT_PROMO, id: nextId('promo') }
  const insertAt = Math.min(DEFAULT_PROMO_INDEX, cards.length)
  const blocks = [...cards.slice(0, insertAt), promo, ...cards.slice(insertAt)]
  return {
    templateId: DEFAULT_TEMPLATE_ID,
    title: DEFAULT_DOCUMENT_TEXT.title,
    subtitle: DEFAULT_DOCUMENT_TEXT.subtitle,
    blocks,
    footer: {
      ...DEFAULT_DOCUMENT_TEXT.footer,
      navItems: [...DEFAULT_DOCUMENT_TEXT.footer.navItems]
    },
    arrangement: { ...DEFAULT_ARRANGEMENT },
    cardConfig: { ...DEFAULT_CARD_CONFIG },
    photos: []
  }
}
