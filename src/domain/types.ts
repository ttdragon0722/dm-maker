/** DM 領域模型 */

export interface Property {
  /** Excel「檔名」欄，同時是對應圖片檔名（如 01_1044784） */
  fileKey: string
  /** 卡片左上角顯示編號（預設取 fileKey 底線前綴，如 01） */
  displayNo: string
  code: string
  name: string
  address: string
  /** 萬元 */
  priceOld: number
  /** 萬元 */
  priceNew: number
  /** 建物登記坪數 */
  sizePing: number
  propertyType: string
  rooms: number | null
  livingRooms: number | null
  bathrooms: number | null
  /** 對應到的圖片 data URL；null 表示缺圖，渲染時用 placeholder */
  imageDataUrl: string | null
}

export interface PropertyCardBlock {
  kind: 'property-card'
  id: string
  property: Property
}

export interface PromoBlock {
  kind: 'promo'
  id: string
  enabled: boolean
  title: string
  bullets: string[]
  /** 宣傳區塊使用的成圖 data URL；null 表示使用內建預設圖（promo-search.png） */
  imageDataUrl: string | null
}

/** DM 網格中的一個區塊；未來擴充新版面元素時新增 kind */
export type DmBlock = PropertyCardBlock | PromoBlock


export interface DmFooter {
  bannerLine1: string
  bannerLine2: string
  sideLine1: string
  sideLine2: string
  navItems: string[]
  legalText: string
  /** 業務照片 data URL；null 表示使用內建預設照片 */
  agentPhotoDataUrl: string | null
}

/** 卡片區排列設定（畫布座標 px）：左上起點與卡片間距；預設與範圍見 domain/arrangement.ts */
export interface DmArrangement {
  /** 卡片區左緣位置 */
  x: number
  /** 卡片區起始高度 */
  y: number
  /** 卡片間距 */
  gap: number
}

/** 圖片顯示區域（裁切），相對原圖的比例（0–1） */
export interface PhotoCrop {
  x: number
  y: number
  width: number
  height: number
}

/** 疊在畫布上的自由圖片（業務照片）：可拖曳移動、控點縮放、裁切顯示區域 */
export interface DmPhoto {
  id: string
  /** 圖片 data URL（來自素材庫） */
  dataUrl: string
  /** 原圖像素尺寸，用來維持顯示內容的長寬比（縮放等比、裁切後框高自動跟隨） */
  naturalWidth: number
  naturalHeight: number
  /** 在畫布上的位置與尺寸（px） */
  x: number
  y: number
  width: number
  height: number
  crop: PhotoCrop
}

/** 編輯卡片視窗中可點選的區塊：文字區塊＋物件照片 */
export type CardBlockKey = CardTextKey | 'image'

/** 卡片上可個別調整字級的文字區塊 */
export type CardTextKey =
  | 'displayNo'
  | 'code'
  | 'name'
  | 'address'
  | 'sizePing'
  | 'propertyType'
  | 'rooms'
  | 'priceOld'
  | 'priceNew'

/** 卡片元素顯示開關（物件名稱、照片、現價為必要元素，不提供關閉） */
export interface DmCardConfig {
  /** 左上編號角標 */
  showDisplayNo: boolean
  /** 物件編號列 */
  showCode: boolean
  showAddress: boolean
  showSizePing: boolean
  showPropertyType: boolean
  /** 原價（劃線價） */
  showPriceOld: boolean
  /** 房/廳/衛 */
  showRooms: boolean
  /** 地址下方的虛線分隔線 */
  showDivider: boolean
  /** 卡片文字整體縮放倍率（1 = 原始大小），範圍見 dm-factory 的 CARD_FONT_SCALE_LIMITS */
  fontScale: number
  /** 各文字區塊的主要字級（px）；附屬文字（單位、標籤）依預設比例縮放，最終大小再乘 fontScale */
  fontSizes: Record<CardTextKey, number>
  /** 物件照片顯示高度（px），範圍見 dm-factory 的 CARD_IMAGE_HEIGHT_LIMITS */
  imageHeight: number
}

export interface DmDocument {
  templateId: string
  title: string
  /** 副標題，支援 `*文字*` 強調語法（見 domain/markdown.ts） */
  subtitle: string
  blocks: DmBlock[]
  footer: DmFooter
  arrangement: DmArrangement
  cardConfig: DmCardConfig
  photos: DmPhoto[]
}

export interface RowError {
  rowNumber: number
  message: string
}

export interface ParsedExcel {
  properties: Property[]
  errors: RowError[]
}
