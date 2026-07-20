import { create } from 'zustand'
import type {
  CardTextKey,
  DmArrangement,
  DmCardConfig,
  DmDocument,
  DmFooter,
  DmPhoto,
  PhotoCrop,
  Property,
  PromoBlock,
  RowError
} from '@/domain/types'
import {
  clampFontScale,
  clampFontSize,
  clampImageHeight,
  createDmDocument
} from '@/domain/dm-factory'
import { clampArrangement } from '@/domain/arrangement'
import {
  clampCrop,
  clampPhotoBox,
  cropAspectHeight,
  nudgeBox,
  withReplacedImage,
  type PhotoBox
} from '@/domain/photo'

export interface DmState {
  document: DmDocument | null
  rowErrors: RowError[]
  excelFilePath: string | null
  imagesDir: string | null
  /** 預覽區目前選取的照片；null 表示未選取 */
  selectedPhotoId: string | null
  /** 「請把預覽捲到選取的照片」訊號：每次遞增，PreviewPane 監看此值觸發平滑捲動 */
  photoRevealNonce: number

  loadExcel(filePath: string, properties: Property[], errors: RowError[]): void
  applyImages(dir: string, images: Record<string, string>): void
  updateTitle(title: string): void
  updateSubtitle(subtitle: string): void
  updateCard(blockId: string, patch: Partial<Property>): void
  updatePromo(patch: Partial<Pick<PromoBlock, 'enabled' | 'title' | 'bullets' | 'imageDataUrl'>>): void
  movePromo(direction: -1 | 1): void
  updateFooter(patch: Partial<DmFooter>): void
  updateArrangement(patch: Partial<DmArrangement>): void
  updateCardConfig(patch: Partial<DmCardConfig>): void
  updateCardFontSize(key: CardTextKey, size: number): void
  addPhoto(photo: DmPhoto): void
  /** 選取照片（不捲動預覽）；預覽區點選照片時使用 */
  selectPhoto(id: string | null): void
  /** 選取照片並要求預覽平滑捲動過去；圖層清單點選時使用 */
  revealPhoto(id: string): void
  updatePhotoBox(id: string, patch: Partial<PhotoBox>): void
  /** 換掉照片使用的圖片，位置與寬度保持不變（框高依新圖比例重算、裁切重設） */
  replacePhotoImage(
    id: string,
    dataUrl: string,
    naturalWidth: number,
    naturalHeight: number
  ): void
  /** 方向鍵微調位置 */
  nudgePhoto(id: string, dx: number, dy: number): void
  updatePhotoCrop(id: string, crop: PhotoCrop): void
  /** 調整照片圖層順序（photos 陣列順序＝圖層，越後面越上層） */
  movePhotoLayer(id: string, action: 'up' | 'down' | 'top' | 'bottom'): void
  removePhoto(id: string): void
}

const updateDocument = (
  state: DmState,
  updater: (doc: DmDocument) => DmDocument
): Partial<DmState> => (state.document ? { document: updater(state.document) } : {})

export const useDmStore = create<DmState>((set) => ({
  document: null,
  rowErrors: [],
  excelFilePath: null,
  imagesDir: null,
  selectedPhotoId: null,
  photoRevealNonce: 0,

  loadExcel: (filePath, properties, errors) =>
    set({
      document: createDmDocument(properties),
      rowErrors: errors,
      excelFilePath: filePath,
      imagesDir: null,
      selectedPhotoId: null
    }),

  applyImages: (dir, images) =>
    set((state) => ({
      imagesDir: dir,
      ...updateDocument(state, (doc) => ({
        ...doc,
        blocks: doc.blocks.map((block) =>
          block.kind === 'property-card'
            ? {
                ...block,
                property: {
                  ...block.property,
                  imageDataUrl: images[block.property.fileKey] ?? null
                }
              }
            : block
        )
      }))
    })),

  updateTitle: (title) => set((state) => updateDocument(state, (doc) => ({ ...doc, title }))),

  updateSubtitle: (subtitle) =>
    set((state) => updateDocument(state, (doc) => ({ ...doc, subtitle }))),

  updateCard: (blockId, patch) =>
    set((state) =>
      updateDocument(state, (doc) => ({
        ...doc,
        blocks: doc.blocks.map((block) =>
          block.kind === 'property-card' && block.id === blockId
            ? { ...block, property: { ...block.property, ...patch } }
            : block
        )
      }))
    ),

  updatePromo: (patch) =>
    set((state) =>
      updateDocument(state, (doc) => ({
        ...doc,
        blocks: doc.blocks.map((block) =>
          block.kind === 'promo' ? { ...block, ...patch } : block
        )
      }))
    ),

  movePromo: (direction) =>
    set((state) =>
      updateDocument(state, (doc) => {
        const index = doc.blocks.findIndex((block) => block.kind === 'promo')
        if (index < 0) return doc
        const target = index + direction
        if (target < 0 || target >= doc.blocks.length) return doc
        const blocks = [...doc.blocks]
        const [promo] = blocks.splice(index, 1)
        blocks.splice(target, 0, promo)
        return { ...doc, blocks }
      })
    ),

  updateFooter: (patch) =>
    set((state) =>
      updateDocument(state, (doc) => ({ ...doc, footer: { ...doc.footer, ...patch } }))
    ),

  updateArrangement: (patch) =>
    set((state) =>
      updateDocument(state, (doc) => ({
        ...doc,
        arrangement: clampArrangement({ ...doc.arrangement, ...patch })
      }))
    ),

  updateCardConfig: (patch) =>
    set((state) =>
      updateDocument(state, (doc) => {
        const merged = { ...doc.cardConfig, ...patch }
        return {
          ...doc,
          cardConfig: {
            ...merged,
            fontScale: clampFontScale(merged.fontScale),
            imageHeight: clampImageHeight(merged.imageHeight)
          }
        }
      })
    ),

  updateCardFontSize: (key, size) =>
    set((state) =>
      updateDocument(state, (doc) => ({
        ...doc,
        cardConfig: {
          ...doc.cardConfig,
          fontSizes: { ...doc.cardConfig.fontSizes, [key]: clampFontSize(size) }
        }
      }))
    ),

  addPhoto: (photo) =>
    set((state) =>
      updateDocument(state, (doc) => ({ ...doc, photos: [...doc.photos, photo] }))
    ),

  selectPhoto: (id) => set({ selectedPhotoId: id }),

  revealPhoto: (id) =>
    set((state) => ({
      selectedPhotoId: id,
      photoRevealNonce: state.photoRevealNonce + 1
    })),

  nudgePhoto: (id, dx, dy) =>
    set((state) =>
      updateDocument(state, (doc) => ({
        ...doc,
        photos: doc.photos.map((photo) =>
          photo.id === id ? { ...photo, ...clampPhotoBox(nudgeBox(photo, dx, dy)) } : photo
        )
      }))
    ),

  updatePhotoBox: (id, patch) =>
    set((state) =>
      updateDocument(state, (doc) => ({
        ...doc,
        photos: doc.photos.map((photo) =>
          photo.id === id ? { ...photo, ...clampPhotoBox({ ...photo, ...patch }) } : photo
        )
      }))
    ),

  replacePhotoImage: (id, dataUrl, naturalWidth, naturalHeight) =>
    set((state) =>
      updateDocument(state, (doc) => ({
        ...doc,
        photos: doc.photos.map((photo) =>
          photo.id === id
            ? withReplacedImage(photo, dataUrl, naturalWidth, naturalHeight)
            : photo
        )
      }))
    ),

  updatePhotoCrop: (id, crop) =>
    set((state) =>
      updateDocument(state, (doc) => ({
        ...doc,
        photos: doc.photos.map((photo) => {
          if (photo.id !== id) return photo
          const nextCrop = clampCrop(crop)
          // 框高跟隨裁切區域的內容比例，確保顯示內容永不變形
          const box = clampPhotoBox({
            ...photo,
            height: cropAspectHeight({ ...photo, crop: nextCrop }, photo.height)
          })
          return { ...photo, ...box, crop: nextCrop }
        })
      }))
    ),

  movePhotoLayer: (id, action) =>
    set((state) =>
      updateDocument(state, (doc) => {
        const index = doc.photos.findIndex((photo) => photo.id === id)
        if (index < 0) return doc
        const target =
          action === 'up'
            ? index + 1
            : action === 'down'
              ? index - 1
              : action === 'top'
                ? doc.photos.length - 1
                : 0
        const clamped = Math.min(Math.max(target, 0), doc.photos.length - 1)
        if (clamped === index) return doc
        const photos = [...doc.photos]
        const [photo] = photos.splice(index, 1)
        photos.splice(clamped, 0, photo)
        return { ...doc, photos }
      })
    ),

  removePhoto: (id) =>
    set((state) => ({
      ...(state.selectedPhotoId === id ? { selectedPhotoId: null } : {}),
      ...updateDocument(state, (doc) => ({
        ...doc,
        photos: doc.photos.filter((photo) => photo.id !== id)
      }))
    }))
}))
