import { beforeEach, describe, expect, it } from 'vitest'
import { useDmStore } from '../dm-store'
import type { Property } from '@/domain/types'

const makeProperty = (fileKey: string, name: string): Property => ({
  fileKey,
  displayNo: fileKey.split('_')[0],
  code: '123',
  name,
  address: '北屯區樹孝路',
  priceOld: 1842,
  priceNew: 1799,
  sizePing: 58.9,
  propertyType: '大樓',
  rooms: 3,
  livingRooms: 2,
  bathrooms: 2,
  imageDataUrl: null
})

const load = () =>
  useDmStore
    .getState()
    .loadExcel('C:/test.xlsx', [makeProperty('01_a', '物件一'), makeProperty('02_b', '物件二')], [])

beforeEach(() => {
  useDmStore.setState({
    document: null,
    rowErrors: [],
    excelFilePath: null,
    imagesDir: null,
    selectedPhotoId: null,
    photoRevealNonce: 0
  })
})

describe('dm-store', () => {
  it('loadExcel 建立文件：卡片＋promo 區塊', () => {
    load()
    const doc = useDmStore.getState().document
    expect(doc).not.toBeNull()
    expect(doc!.blocks.filter((b) => b.kind === 'property-card')).toHaveLength(2)
    expect(doc!.blocks.filter((b) => b.kind === 'promo')).toHaveLength(1)
  })

  it('applyImages 只更新對到的卡片，且不改動原物件（不可變）', () => {
    load()
    const before = useDmStore.getState().document!
    const beforeFirst = before.blocks.find((b) => b.kind === 'property-card')!
    useDmStore.getState().applyImages('D:/imgs', { '01_a': 'data:image/png;base64,xx' })
    const after = useDmStore.getState().document!
    expect(after).not.toBe(before)
    const cards = after.blocks.filter((b) => b.kind === 'property-card')
    expect(cards[0].kind === 'property-card' && cards[0].property.imageDataUrl).toBe(
      'data:image/png;base64,xx'
    )
    expect(cards[1].kind === 'property-card' && cards[1].property.imageDataUrl).toBeNull()
    expect(beforeFirst.kind === 'property-card' && beforeFirst.property.imageDataUrl).toBeNull()
  })

  it('updateCard 只改指定卡片', () => {
    load()
    const doc = useDmStore.getState().document!
    const first = doc.blocks.find((b) => b.kind === 'property-card')!
    useDmStore.getState().updateCard(first.id, { name: '改名' })
    const cards = useDmStore.getState().document!.blocks.filter((b) => b.kind === 'property-card')
    expect(cards[0].kind === 'property-card' && cards[0].property.name).toBe('改名')
    expect(cards[1].kind === 'property-card' && cards[1].property.name).toBe('物件二')
  })

  it('updatePromo 與 movePromo', () => {
    load()
    useDmStore.getState().updatePromo({ enabled: false, title: '新標題' })
    let doc = useDmStore.getState().document!
    const promo = doc.blocks.find((b) => b.kind === 'promo')!
    expect(promo.kind === 'promo' && promo.enabled).toBe(false)
    expect(promo.kind === 'promo' && promo.title).toBe('新標題')

    const indexBefore = doc.blocks.findIndex((b) => b.kind === 'promo')
    useDmStore.getState().movePromo(-1)
    doc = useDmStore.getState().document!
    expect(doc.blocks.findIndex((b) => b.kind === 'promo')).toBe(indexBefore - 1)
  })

  it('movePromo 不會超出邊界', () => {
    load()
    // promo 在 2 張卡片後（index 2），往後移一步到底
    useDmStore.getState().movePromo(1)
    const doc = useDmStore.getState().document!
    const index = doc.blocks.findIndex((b) => b.kind === 'promo')
    useDmStore.getState().movePromo(1)
    expect(useDmStore.getState().document!.blocks.findIndex((b) => b.kind === 'promo')).toBe(index)
  })

  it('loadExcel 建立文件時帶入預設卡片設定與排列設定', () => {
    load()
    const doc = useDmStore.getState().document!
    expect(doc.footer.agentPhotoDataUrl).toBeNull()
    expect(doc.arrangement).toEqual({ x: 40, y: 390, gap: 20 })
    expect(doc.cardConfig).toEqual({
      showDisplayNo: true,
      showCode: true,
      showAddress: true,
      showSizePing: true,
      showPropertyType: true,
      showPriceOld: true,
      showRooms: false,
      showDivider: true,
      fontScale: 1,
      fontSizes: {
        displayNo: 24,
        code: 15,
        name: 17,
        address: 13,
        sizePing: 20,
        propertyType: 15,
        rooms: 13,
        priceOld: 19,
        priceNew: 30
      },
      imageHeight: 172
    })
  })

  it('updateArrangement 局部更新、夾住範圍且不改動原文件（不可變）', () => {
    load()
    const before = useDmStore.getState().document!
    useDmStore.getState().updateArrangement({ y: 500, gap: 32 })
    const after = useDmStore.getState().document!
    expect(after).not.toBe(before)
    expect(before.arrangement).toEqual({ x: 40, y: 390, gap: 20 })
    expect(after.arrangement).toEqual({ x: 40, y: 500, gap: 32 })

    useDmStore.getState().updateArrangement({ x: 99999, y: -5, gap: 999 })
    expect(useDmStore.getState().document!.arrangement).toEqual({ x: 300, y: 0, gap: 80 })
  })

  it('照片：新增/移動縮放（夾最小尺寸）/裁切（夾範圍）/刪除', () => {
    load()
    const photo = {
      id: 'photo-1',
      dataUrl: 'data:image/png;base64,x',
      naturalWidth: 800,
      naturalHeight: 600,
      x: 100,
      y: 200,
      width: 320,
      height: 240,
      crop: { x: 0, y: 0, width: 1, height: 1 }
    }
    useDmStore.getState().addPhoto(photo)
    expect(useDmStore.getState().document!.photos).toHaveLength(1)

    useDmStore.getState().updatePhotoBox('photo-1', { x: 150, width: 5 })
    let stored = useDmStore.getState().document!.photos[0]
    expect(stored.x).toBe(150)
    expect(stored.width).toBe(40)
    expect(stored.height).toBe(240)

    useDmStore.getState().updatePhotoCrop('photo-1', { x: 0.9, y: 0, width: 0.5, height: 0.5 })
    stored = useDmStore.getState().document!.photos[0]
    expect(stored.crop).toEqual({ x: 0.5, y: 0, width: 0.5, height: 0.5 })
    // 框高跟隨裁切內容比例（內容 400×300 → 高 = 40 × 300/400 = 30 → 夾到最小 40）
    expect(stored.height).toBe(40)

    useDmStore.getState().removePhoto('photo-1')
    expect(useDmStore.getState().document!.photos).toHaveLength(0)
  })

  it('updatePhotoCrop 依裁切比例調整框高（不變形）', () => {
    load()
    useDmStore.getState().addPhoto({
      id: 'photo-2',
      dataUrl: 'd',
      naturalWidth: 1000,
      naturalHeight: 1000,
      x: 0,
      y: 0,
      width: 300,
      height: 300,
      crop: { x: 0, y: 0, width: 1, height: 1 }
    })
    // 裁切成上半部（寬 1、高 0.5）→ 內容比例 2:1 → 框高 = 300/2 = 150
    useDmStore.getState().updatePhotoCrop('photo-2', { x: 0, y: 0, width: 1, height: 0.5 })
    const stored = useDmStore.getState().document!.photos[0]
    expect(stored.width).toBe(300)
    expect(stored.height).toBe(150)
  })

  it('updateCardFontSize 只改指定區塊字級並夾住範圍（不可變）', () => {
    load()
    const before = useDmStore.getState().document!
    useDmStore.getState().updateCardFontSize('name', 22)
    const after = useDmStore.getState().document!
    expect(after).not.toBe(before)
    expect(before.cardConfig.fontSizes.name).toBe(17)
    expect(after.cardConfig.fontSizes.name).toBe(22)
    expect(after.cardConfig.fontSizes.priceNew).toBe(30)

    useDmStore.getState().updateCardFontSize('priceNew', 999)
    expect(useDmStore.getState().document!.cardConfig.fontSizes.priceNew).toBe(60)
    useDmStore.getState().updateCardFontSize('rooms', 1)
    expect(useDmStore.getState().document!.cardConfig.fontSizes.rooms).toBe(8)
  })

  it('updateCardConfig 局部更新元素開關並夾住文字倍率', () => {
    load()
    useDmStore.getState().updateCardConfig({ showPriceOld: false, showRooms: true })
    const config = useDmStore.getState().document!.cardConfig
    expect(config.showPriceOld).toBe(false)
    expect(config.showRooms).toBe(true)
    expect(config.showAddress).toBe(true)
    expect(config.fontScale).toBe(1)

    useDmStore.getState().updateCardConfig({ fontScale: 1.2 })
    expect(useDmStore.getState().document!.cardConfig.fontScale).toBe(1.2)
    useDmStore.getState().updateCardConfig({ fontScale: 99 })
    expect(useDmStore.getState().document!.cardConfig.fontScale).toBe(1.4)
    useDmStore.getState().updateCardConfig({ fontScale: 0 })
    expect(useDmStore.getState().document!.cardConfig.fontScale).toBe(0.7)

    useDmStore.getState().updateCardConfig({ imageHeight: 999 })
    expect(useDmStore.getState().document!.cardConfig.imageHeight).toBe(400)
    useDmStore.getState().updateCardConfig({ imageHeight: 10 })
    expect(useDmStore.getState().document!.cardConfig.imageHeight).toBe(80)
  })

  it('movePhotoLayer 調整圖層順序且不越界', () => {
    load()
    const makePhoto = (id: string) => ({
      id,
      dataUrl: 'd',
      naturalWidth: 100,
      naturalHeight: 100,
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      crop: { x: 0, y: 0, width: 1, height: 1 }
    })
    useDmStore.getState().addPhoto(makePhoto('a'))
    useDmStore.getState().addPhoto(makePhoto('b'))
    useDmStore.getState().addPhoto(makePhoto('c'))
    const ids = () => useDmStore.getState().document!.photos.map((p) => p.id)

    useDmStore.getState().movePhotoLayer('a', 'up')
    expect(ids()).toEqual(['b', 'a', 'c'])
    useDmStore.getState().movePhotoLayer('a', 'top')
    expect(ids()).toEqual(['b', 'c', 'a'])
    useDmStore.getState().movePhotoLayer('a', 'up')
    expect(ids()).toEqual(['b', 'c', 'a'])
    useDmStore.getState().movePhotoLayer('a', 'bottom')
    expect(ids()).toEqual(['a', 'b', 'c'])
    useDmStore.getState().movePhotoLayer('c', 'down')
    expect(ids()).toEqual(['a', 'c', 'b'])
  })

  it('updateTitle / updateSubtitle / updateFooter', () => {
    load()
    useDmStore.getState().updateTitle('本週精選')
    useDmStore.getState().updateSubtitle('關注*種籽團隊*！')
    useDmStore.getState().updateFooter({ bannerLine2: '快來私訊' })
    const doc = useDmStore.getState().document!
    expect(doc.title).toBe('本週精選')
    expect(doc.subtitle).toBe('關注*種籽團隊*！')
    expect(doc.footer.bannerLine2).toBe('快來私訊')
  })
})

describe('dm-store：照片選取與微調', () => {
  const makePhoto = (id: string) => ({
    id,
    dataUrl: 'd',
    naturalWidth: 100,
    naturalHeight: 100,
    x: 50,
    y: 60,
    width: 100,
    height: 100,
    crop: { x: 0, y: 0, width: 1, height: 1 }
  })

  it('selectPhoto 只改選取，不發出捲動訊號', () => {
    load()
    useDmStore.getState().addPhoto(makePhoto('a'))
    useDmStore.getState().selectPhoto('a')
    expect(useDmStore.getState().selectedPhotoId).toBe('a')
    expect(useDmStore.getState().photoRevealNonce).toBe(0)
  })

  it('revealPhoto 選取並遞增捲動訊號', () => {
    load()
    useDmStore.getState().addPhoto(makePhoto('a'))
    useDmStore.getState().revealPhoto('a')
    useDmStore.getState().revealPhoto('a')
    expect(useDmStore.getState().selectedPhotoId).toBe('a')
    expect(useDmStore.getState().photoRevealNonce).toBe(2)
  })

  it('removePhoto 會清掉對該照片的選取', () => {
    load()
    useDmStore.getState().addPhoto(makePhoto('a'))
    useDmStore.getState().addPhoto(makePhoto('b'))
    useDmStore.getState().selectPhoto('a')
    useDmStore.getState().removePhoto('b')
    expect(useDmStore.getState().selectedPhotoId).toBe('a')
    useDmStore.getState().removePhoto('a')
    expect(useDmStore.getState().selectedPhotoId).toBeNull()
  })

  it('nudgePhoto 位移指定照片且不動到其他照片', () => {
    load()
    useDmStore.getState().addPhoto(makePhoto('a'))
    useDmStore.getState().addPhoto(makePhoto('b'))
    useDmStore.getState().nudgePhoto('a', -10, 5)
    const photos = useDmStore.getState().document!.photos
    expect(photos.find((p) => p.id === 'a')).toMatchObject({ x: 40, y: 65 })
    expect(photos.find((p) => p.id === 'b')).toMatchObject({ x: 50, y: 60 })
  })
})

describe('dm-store：宣傳區塊換圖', () => {
  it('updatePromo 可設定與還原宣傳圖', () => {
    load()
    const promo = () => useDmStore.getState().document!.blocks.find((b) => b.kind === 'promo')!
    expect(promo()).toMatchObject({ imageDataUrl: null })
    useDmStore.getState().updatePromo({ imageDataUrl: 'data:image/png;base64,AAA' })
    expect(promo()).toMatchObject({ imageDataUrl: 'data:image/png;base64,AAA' })
    useDmStore.getState().updatePromo({ imageDataUrl: null })
    expect(promo()).toMatchObject({ imageDataUrl: null })
  })
})
