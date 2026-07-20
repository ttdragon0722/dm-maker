import type { DmPhoto, PhotoCrop } from './types'

/** 畫布自由圖片（業務照片）的建立與位置/尺寸/裁切純函式 */

/** 圖片在畫布上的最小邊長（px） */
export const PHOTO_MIN_SIZE = 40

/** 裁切區域的最小邊長（相對原圖比例） */
export const CROP_MIN = 0.05

/** 顯示整張圖（未裁切） */
export const FULL_CROP: PhotoCrop = { x: 0, y: 0, width: 1, height: 1 }

/** 新照片的預設寬度（px）與預設縱向位置 */
const DEFAULT_PHOTO_WIDTH = 320
const DEFAULT_PHOTO_Y = 480

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max)

let photoCounter = 0
const nextPhotoId = (): string => `photo-${Date.now().toString(36)}-${photoCounter++}`

/** 依原圖長寬比建立照片，水平置中於畫布 */
export function createPhoto(
  dataUrl: string,
  naturalWidth: number,
  naturalHeight: number,
  canvasWidth: number
): DmPhoto {
  const width = Math.min(DEFAULT_PHOTO_WIDTH, canvasWidth)
  const aspect = naturalWidth > 0 && naturalHeight > 0 ? naturalHeight / naturalWidth : 1
  const height = Math.max(PHOTO_MIN_SIZE, Math.round(width * aspect))
  return {
    id: nextPhotoId(),
    dataUrl,
    naturalWidth,
    naturalHeight,
    x: Math.round((canvasWidth - width) / 2),
    y: DEFAULT_PHOTO_Y,
    width,
    height,
    crop: { ...FULL_CROP }
  }
}

export interface PhotoBox {
  x: number
  y: number
  width: number
  height: number
}

/** 尺寸不小於最小邊長並取整（位置不限制，超出畫布由 overflow 裁掉） */
export function clampPhotoBox(box: PhotoBox): PhotoBox {
  return {
    x: Math.round(box.x),
    y: Math.round(box.y),
    width: Math.max(PHOTO_MIN_SIZE, Math.round(box.width)),
    height: Math.max(PHOTO_MIN_SIZE, Math.round(box.height))
  }
}

/** 裁切區域限制在原圖範圍內且不小於最小比例 */
export function clampCrop(crop: PhotoCrop): PhotoCrop {
  const width = clamp(crop.width, CROP_MIN, 1)
  const height = clamp(crop.height, CROP_MIN, 1)
  return {
    x: clamp(crop.x, 0, 1 - width),
    y: clamp(crop.y, 0, 1 - height),
    width,
    height
  }
}

/** 換成另一張圖但保留位置與寬度：裁切重設為整張圖，
 *  框高依新圖比例重算，避免沿用舊圖比例造成顯示內容變形 */
export function withReplacedImage(
  photo: DmPhoto,
  dataUrl: string,
  naturalWidth: number,
  naturalHeight: number
): DmPhoto {
  const replaced = {
    ...photo,
    dataUrl,
    naturalWidth,
    naturalHeight,
    crop: { ...FULL_CROP }
  }
  return {
    ...replaced,
    ...clampPhotoBox({ ...replaced, height: cropAspectHeight(replaced, photo.height) })
  }
}

/** 方向鍵微調照片位置的步進（px）；按住 Shift 用大步進 */
export const NUDGE_STEP = 1
export const NUDGE_STEP_FAST = 10

/** 方向鍵位移：只改位置不改尺寸 */
export function nudgeBox(box: PhotoBox, dx: number, dy: number): PhotoBox {
  return { ...box, x: box.x + dx, y: box.y + dy }
}

export type ResizeMode = 'move' | 'nw' | 'ne' | 'sw' | 'se'

/** 依拖曳模式（移動或四角控點）計算新的方框；縮小到 minSize 時固定對邊不再縮 */
export function dragBox(
  base: PhotoBox,
  mode: ResizeMode,
  dx: number,
  dy: number,
  minSize: number = PHOTO_MIN_SIZE
): PhotoBox {
  if (mode === 'move') return { ...base, x: base.x + dx, y: base.y + dy }

  let { x, y, width, height } = base
  if (mode.includes('e')) width = base.width + dx
  if (mode.includes('s')) height = base.height + dy
  if (mode.includes('w')) {
    width = base.width - dx
    x = base.x + dx
  }
  if (mode.includes('n')) {
    height = base.height - dy
    y = base.y + dy
  }
  if (width < minSize) {
    if (mode.includes('w')) x = base.x + base.width - minSize
    width = minSize
  }
  if (height < minSize) {
    if (mode.includes('n')) y = base.y + base.height - minSize
    height = minSize
  }
  return { x, y, width, height }
}

/** 四角控點等比縮放（保持長寬比，取滑鼠位移較大的軸當縮放依據）；move 同 dragBox */
export function dragBoxAspect(
  base: PhotoBox,
  mode: ResizeMode,
  dx: number,
  dy: number,
  minSize: number = PHOTO_MIN_SIZE
): PhotoBox {
  if (mode === 'move') return dragBox(base, mode, dx, dy, minSize)

  const dw = mode.includes('e') ? dx : -dx
  const dh = mode.includes('s') ? dy : -dy
  const scaleFromWidth = (base.width + dw) / base.width
  const scaleFromHeight = (base.height + dh) / base.height
  let scale = Math.abs(dx) >= Math.abs(dy) ? scaleFromWidth : scaleFromHeight
  scale = Math.max(scale, minSize / base.width, minSize / base.height)

  const width = base.width * scale
  const height = base.height * scale
  return {
    x: mode.includes('w') ? base.x + base.width - width : base.x,
    y: mode.includes('n') ? base.y + base.height - height : base.y,
    width,
    height
  }
}

/** 依裁切區域的內容比例算出框高（維持顯示內容不變形）；原圖尺寸無效時回傳原高度 */
export function cropAspectHeight(photo: {
  naturalWidth: number
  naturalHeight: number
  width: number
  crop: PhotoCrop
}, fallbackHeight: number): number {
  const contentWidth = photo.crop.width * photo.naturalWidth
  const contentHeight = photo.crop.height * photo.naturalHeight
  if (contentWidth <= 0 || contentHeight <= 0) return fallbackHeight
  return photo.width * (contentHeight / contentWidth)
}
