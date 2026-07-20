import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { RotateCcw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { dragBox, FULL_CROP, type ResizeMode } from '@/domain/photo'
import { useDmStore } from '@/store/dm-store'

/** 裁切框最小顯示邊長（px） */
const CROP_MIN_DISPLAY = 24

interface DragState {
  pointerId: number
  mode: ResizeMode
  startX: number
  startY: number
  base: { x: number; y: number; width: number; height: number }
}

const HANDLE_CORNERS: { mode: Exclude<ResizeMode, 'move'>; cursor: string; style: React.CSSProperties }[] = [
  { mode: 'nw', cursor: 'nwse-resize', style: { left: -6, top: -6 } },
  { mode: 'ne', cursor: 'nesw-resize', style: { right: -6, top: -6 } },
  { mode: 'sw', cursor: 'nesw-resize', style: { left: -6, bottom: -6 } },
  { mode: 'se', cursor: 'nwse-resize', style: { right: -6, bottom: -6 } }
]

interface PhotoCropDialogProps {
  photoId: string
  onClose: () => void
}

/** 照片顯示區域編輯視窗：拖曳/縮放裁切框，決定照片在 DM 上顯示原圖的哪個區域。
 *  整張圖等比縮放塞進視窗（不出現捲軸），實際顯示尺寸以 ResizeObserver 量測 */
export function PhotoCropDialog({ photoId, onClose }: PhotoCropDialogProps) {
  const photo = useDmStore((s) => s.document?.photos.find((p) => p.id === photoId) ?? null)
  const updatePhotoCrop = useDmStore((s) => s.updatePhotoCrop)
  const dragRef = useRef<DragState | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  /** 圖片實際顯示尺寸（受 max-width/max-height 約束後的結果） */
  const [displaySize, setDisplaySize] = useState<{ width: number; height: number } | null>(null)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  // 照片被刪除時自動關閉
  useEffect(() => {
    if (!photo) onClose()
  }, [photo, onClose])

  // 量測圖片顯示尺寸（載入完成與視窗大小改變都會更新）
  useEffect(() => {
    const img = imgRef.current
    if (!img) return
    const update = () => {
      if (img.clientWidth > 0 && img.clientHeight > 0) {
        setDisplaySize({ width: img.clientWidth, height: img.clientHeight })
      }
    }
    const observer = new ResizeObserver(update)
    observer.observe(img)
    update()
    return () => observer.disconnect()
  }, [photo?.dataUrl])

  if (!photo) return null

  const size = displaySize ?? { width: 0, height: 0 }
  const cropPx = {
    x: photo.crop.x * size.width,
    y: photo.crop.y * size.height,
    width: photo.crop.width * size.width,
    height: photo.crop.height * size.height
  }

  const applyCropPx = (box: { x: number; y: number; width: number; height: number }) => {
    if (size.width <= 0 || size.height <= 0) return
    updatePhotoCrop(photo.id, {
      x: box.x / size.width,
      y: box.y / size.height,
      width: box.width / size.width,
      height: box.height / size.height
    })
  }

  const startDrag = (event: React.PointerEvent<HTMLElement>, mode: ResizeMode) => {
    if (event.button !== 0) return
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      pointerId: event.pointerId,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      base: cropPx
    }
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    applyCropPx(dragBox(drag.base, drag.mode, dx, dy, CROP_MIN_DISPLAY))
  }

  const handlePointerEnd = (event: React.PointerEvent<HTMLElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return
    dragRef.current = null
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] max-w-[90vw] flex-col rounded-lg border bg-background shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* 標題列 */}
        <div className="flex shrink-0 items-center justify-between gap-6 border-b px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold">編輯顯示區域</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              拖曳框內移動、拖曳四角縮放；DM 上的照片框會自動跟隨框選區域的比例，不會變形。
            </p>
          </div>
          <Button size="icon" variant="ghost" onClick={onClose} title="關閉">
            <X />
          </Button>
        </div>

        {/* 裁切區：整張圖等比縮放塞進可視範圍，不出現捲軸 */}
        <div className="flex min-h-0 flex-1 items-center justify-center p-4">
          <div className="relative w-fit overflow-hidden rounded-md bg-neutral-800">
            <img
              ref={imgRef}
              src={photo.dataUrl}
              alt=""
              className="block select-none"
              draggable={false}
              style={{ maxWidth: '80vw', maxHeight: '62vh' }}
            />
            {size.width > 0 && (
              <div
                className="absolute"
                style={{
                  left: cropPx.x,
                  top: cropPx.y,
                  width: cropPx.width,
                  height: cropPx.height,
                  cursor: 'move',
                  outline: '2px solid #2563EB',
                  boxShadow: '0 0 0 9999px rgba(0,0,0,0.5)'
                }}
                onPointerDown={(event) => startDrag(event, 'move')}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
              >
                {HANDLE_CORNERS.map(({ mode, cursor, style }) => (
                  <div
                    key={mode}
                    className="absolute h-3 w-3 rounded-full border-2 border-blue-600 bg-white"
                    style={{ cursor, ...style }}
                    onPointerDown={(event) => startDrag(event, mode)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerEnd}
                    onPointerCancel={handlePointerEnd}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 動作列 */}
        <div className="flex shrink-0 items-center justify-between border-t px-4 py-3">
          <Button
            size="sm"
            variant="outline"
            onClick={() => updatePhotoCrop(photo.id, { ...FULL_CROP })}
          >
            <RotateCcw /> 重設為整張圖
          </Button>
          <Button size="sm" onClick={onClose}>
            完成
          </Button>
        </div>
      </div>
    </div>,
    window.document.body
  )
}
