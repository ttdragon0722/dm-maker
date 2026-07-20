import { describe, expect, it } from 'vitest'
import {
  clampCrop,
  clampPhotoBox,
  createPhoto,
  CROP_MIN,
  cropAspectHeight,
  dragBox,
  nudgeBox,
  withReplacedImage,
  dragBoxAspect,
  FULL_CROP,
  PHOTO_MIN_SIZE
} from '../photo'

describe('createPhoto', () => {
  it('依原圖長寬比決定高度並水平置中，記住原圖尺寸', () => {
    const photo = createPhoto('data:image/png;base64,x', 800, 400, 1241)
    expect(photo.width).toBe(320)
    expect(photo.height).toBe(160)
    expect(photo.x).toBe(Math.round((1241 - 320) / 2))
    expect(photo.crop).toEqual(FULL_CROP)
    expect(photo.naturalWidth).toBe(800)
    expect(photo.naturalHeight).toBe(400)
  })

  it('每次產生不同 id', () => {
    const a = createPhoto('d', 100, 100, 1241)
    const b = createPhoto('d', 100, 100, 1241)
    expect(a.id).not.toBe(b.id)
  })
})

describe('clampPhotoBox', () => {
  it('尺寸不小於最小邊長並取整', () => {
    expect(clampPhotoBox({ x: 10.6, y: -20.4, width: 5, height: 500.5 })).toEqual({
      x: 11,
      y: -20,
      width: PHOTO_MIN_SIZE,
      height: 501
    })
  })
})

describe('clampCrop', () => {
  it('限制在原圖範圍內', () => {
    expect(clampCrop({ x: 0.8, y: -0.2, width: 0.5, height: 2 })).toEqual({
      x: 0.5,
      y: 0,
      width: 0.5,
      height: 1
    })
  })

  it('不小於最小比例', () => {
    const crop = clampCrop({ x: 0, y: 0, width: 0.01, height: 0.01 })
    expect(crop.width).toBe(CROP_MIN)
    expect(crop.height).toBe(CROP_MIN)
  })
})

describe('dragBox', () => {
  const base = { x: 100, y: 100, width: 200, height: 100 }

  it('move 平移不改尺寸', () => {
    expect(dragBox(base, 'move', 30, -10)).toEqual({ x: 130, y: 90, width: 200, height: 100 })
  })

  it('se 控點調整寬高，nw 控點同時移動起點', () => {
    expect(dragBox(base, 'se', 50, 20)).toEqual({ x: 100, y: 100, width: 250, height: 120 })
    expect(dragBox(base, 'nw', 50, 20)).toEqual({ x: 150, y: 120, width: 150, height: 80 })
  })

  it('縮到最小尺寸時固定對邊', () => {
    const result = dragBox(base, 'nw', 500, 500, 40)
    expect(result).toEqual({ x: 260, y: 160, width: 40, height: 40 })
  })
})

describe('dragBoxAspect', () => {
  const base = { x: 100, y: 100, width: 200, height: 100 }

  it('se 控點等比放大（以位移較大的軸為準），nw 控點固定右下角', () => {
    expect(dragBoxAspect(base, 'se', 100, 10)).toEqual({
      x: 100,
      y: 100,
      width: 300,
      height: 150
    })
    // nw 往右下拖 → 縮小一半，右下角 (300,200) 不動
    expect(dragBoxAspect(base, 'nw', 100, 10)).toEqual({
      x: 200,
      y: 150,
      width: 100,
      height: 50
    })
  })

  it('等比縮小不低於最小邊長', () => {
    const result = dragBoxAspect(base, 'se', -500, 0, 40)
    expect(result.height).toBe(40)
    expect(result.width).toBe(80)
  })

  it('move 只平移', () => {
    expect(dragBoxAspect(base, 'move', 10, 20)).toEqual({
      x: 110,
      y: 120,
      width: 200,
      height: 100
    })
  })
})

describe('cropAspectHeight', () => {
  it('依裁切內容比例回推框高', () => {
    const photo = {
      naturalWidth: 1000,
      naturalHeight: 500,
      width: 300,
      crop: { x: 0, y: 0, width: 0.5, height: 1 }
    }
    // 內容 500×500（1:1）→ 高 = 300
    expect(cropAspectHeight(photo, 999)).toBe(300)
  })

  it('原圖尺寸無效時回傳 fallback', () => {
    const photo = {
      naturalWidth: 0,
      naturalHeight: 0,
      width: 300,
      crop: { ...FULL_CROP }
    }
    expect(cropAspectHeight(photo, 123)).toBe(123)
  })
})

describe('nudgeBox', () => {
  const box = { x: 100, y: 200, width: 300, height: 150 }

  it('只改位置，不改尺寸', () => {
    expect(nudgeBox(box, -1, 10)).toEqual({ x: 99, y: 210, width: 300, height: 150 })
  })

  it('不就地修改原方框', () => {
    nudgeBox(box, 5, 5)
    expect(box).toEqual({ x: 100, y: 200, width: 300, height: 150 })
  })
})

describe('withReplacedImage', () => {
  const photo = {
    id: 'p1',
    dataUrl: 'old',
    naturalWidth: 400,
    naturalHeight: 800,
    x: 120,
    y: 300,
    width: 200,
    height: 400,
    crop: { x: 0.2, y: 0.2, width: 0.5, height: 0.5 }
  }

  it('保留位置與寬度，框高改依新圖比例（不變形）', () => {
    // 新圖 1000×500（2:1）→ 寬 200 時高應為 100
    const next = withReplacedImage(photo, 'new', 1000, 500)
    expect(next).toMatchObject({ id: 'p1', dataUrl: 'new', x: 120, y: 300, width: 200, height: 100 })
  })

  it('裁切重設為整張圖（舊裁切是對舊圖的比例，不能沿用）', () => {
    expect(withReplacedImage(photo, 'new', 1000, 500).crop).toEqual(FULL_CROP)
  })

  it('不就地修改原照片', () => {
    withReplacedImage(photo, 'new', 1000, 500)
    expect(photo.dataUrl).toBe('old')
    expect(photo.crop).toEqual({ x: 0.2, y: 0.2, width: 0.5, height: 0.5 })
  })
})
