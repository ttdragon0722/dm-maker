import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { DmPhoto } from '@/domain/types'
import { dragBoxAspect, NUDGE_STEP, NUDGE_STEP_FAST, type ResizeMode } from '@/domain/photo'
import { useDmStore } from '@/store/dm-store'
import { PhotoCropDialog } from '@/features/agent-photos/PhotoCropDialog'

interface DragState {
  pointerId: number
  photoId: string
  mode: ResizeMode
  startX: number
  startY: number
  base: { x: number; y: number; width: number; height: number }
}

interface MenuState {
  x: number
  y: number
  photoId: string
}

const HANDLE_CORNERS: { mode: Exclude<ResizeMode, 'move'>; cursor: string; style: (size: number) => React.CSSProperties }[] = [
  { mode: 'nw', cursor: 'nwse-resize', style: (s) => ({ left: -s / 2, top: -s / 2 }) },
  { mode: 'ne', cursor: 'nesw-resize', style: (s) => ({ right: -s / 2, top: -s / 2 }) },
  { mode: 'sw', cursor: 'nesw-resize', style: (s) => ({ left: -s / 2, bottom: -s / 2 }) },
  { mode: 'se', cursor: 'nwse-resize', style: (s) => ({ right: -s / 2, bottom: -s / 2 }) }
]

/** 方向鍵 → 位移方向（x, y） */
const ARROW_DELTAS: Record<string, [number, number] | undefined> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1]
}

/** 預覽區照片編輯層：疊在畫布上（canvasRef 之外，輸出不會拍到）。
 *  點選照片顯示選取框與四角控點，拖曳移動/縮放、方向鍵微調位置；
 *  雙擊直接開啟裁切視窗，右鍵開啟選單（編輯顯示區域、移層、刪除） */
export function PhotoEditLayer({ zoom }: { zoom: number }) {
  const doc = useDmStore((s) => s.document)
  const updatePhotoBox = useDmStore((s) => s.updatePhotoBox)
  const nudgePhoto = useDmStore((s) => s.nudgePhoto)
  const movePhotoLayer = useDmStore((s) => s.movePhotoLayer)
  const removePhoto = useDmStore((s) => s.removePhoto)
  // 選取狀態放 store：側欄圖層清單點選時也要能同步標示與定位
  const selectedId = useDmStore((s) => s.selectedPhotoId)
  const setSelectedId = useDmStore((s) => s.selectPhoto)
  const layerRef = useRef<HTMLDivElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<DragState | null>(null)
  const [menu, setMenu] = useState<MenuState | null>(null)
  const [cropPhotoId, setCropPhotoId] = useState<string | null>(null)

  // 點擊編輯層／選單之外＝取消選取並關閉選單；Esc 同。
  // 側欄圖層清單（data-photo-layer-item）例外：它就是用來選取照片的
  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (menuRef.current?.contains(target)) return
      setMenu(null)
      if (target instanceof Element && target.closest('[data-photo-layer-item]')) return
      if (!layerRef.current?.contains(target)) setSelectedId(null)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setMenu(null)
      setSelectedId(null)
    }
    window.addEventListener('pointerdown', handlePointerDown, true)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, true)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [setSelectedId])

  // 選取後的鍵盤操作：Delete 刪除、方向鍵微調位置（Shift 為 10px）；輸入框聚焦時不攔截
  useEffect(() => {
    if (!selectedId) return
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return
      }
      if (event.key === 'Delete') {
        removePhoto(selectedId)
        setMenu(null)
        return
      }
      const step = event.shiftKey ? NUDGE_STEP_FAST : NUDGE_STEP
      const delta = ARROW_DELTAS[event.key]
      if (!delta) return
      // 攔下預設行為，否則預覽容器會跟著捲動
      event.preventDefault()
      nudgePhoto(selectedId, delta[0] * step, delta[1] * step)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedId, removePhoto, nudgePhoto])

  if (!doc || doc.photos.length === 0) return null

  const startDrag = (
    event: React.PointerEvent<HTMLElement>,
    photo: DmPhoto,
    mode: ResizeMode
  ) => {
    if (event.button !== 0) return
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    setSelectedId(photo.id)
    setMenu(null)
    dragRef.current = {
      pointerId: event.pointerId,
      photoId: photo.id,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      base: { x: photo.x, y: photo.y, width: photo.width, height: photo.height }
    }
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const dx = (event.clientX - drag.startX) / zoom
    const dy = (event.clientY - drag.startY) / zoom
    // 四角控點等比縮放，照片內容不會變形
    updatePhotoBox(drag.photoId, dragBoxAspect(drag.base, drag.mode, dx, dy))
  }

  const handlePointerEnd = (event: React.PointerEvent<HTMLElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return
    dragRef.current = null
  }

  const handleSize = 12 / zoom

  return (
    <>
      <div ref={layerRef} className="pointer-events-none absolute inset-0">
        {doc.photos.map((photo) => {
          const selected = photo.id === selectedId
          return (
            <div
              key={photo.id}
              className="pointer-events-auto absolute"
              style={{
                left: photo.x,
                top: photo.y,
                width: photo.width,
                height: photo.height,
                cursor: 'move',
                outline: selected ? `${2 / zoom}px solid #2563EB` : undefined
              }}
              onPointerDown={(event) => startDrag(event, photo, 'move')}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              onDoubleClick={(event) => {
                event.stopPropagation()
                setSelectedId(photo.id)
                setMenu(null)
                setCropPhotoId(photo.id)
              }}
              onContextMenu={(event) => {
                event.preventDefault()
                event.stopPropagation()
                setSelectedId(photo.id)
                setMenu({ x: event.clientX, y: event.clientY, photoId: photo.id })
              }}
            >
              {selected &&
                HANDLE_CORNERS.map(({ mode, cursor, style }) => (
                  <div
                    key={mode}
                    className="absolute rounded-full border-2 border-blue-600 bg-white"
                    style={{
                      width: handleSize,
                      height: handleSize,
                      cursor,
                      borderWidth: 2 / zoom,
                      ...style(handleSize)
                    }}
                    onPointerDown={(event) => startDrag(event, photo, mode)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerEnd}
                    onPointerCancel={handlePointerEnd}
                  />
                ))}
            </div>
          )
        })}
      </div>

      {/* 右鍵選單（portal 到 body：編輯層在 scale transform 內，fixed 定位會失準） */}
      {menu &&
        createPortal(
          <div
            ref={menuRef}
            className="fixed z-50 min-w-36 rounded-md border bg-background py-1 text-sm shadow-lg"
            style={{ left: menu.x, top: menu.y }}
          >
            <button
              className="block w-full px-3 py-1.5 text-left hover:bg-muted"
              onClick={() => {
                setCropPhotoId(menu.photoId)
                setMenu(null)
              }}
            >
              編輯顯示區域…
            </button>
            <div className="my-1 border-t" />
            {(
              [
                { action: 'top', label: '移到最上層' },
                { action: 'up', label: '上移一層' },
                { action: 'down', label: '下移一層' },
                { action: 'bottom', label: '移到最下層' }
              ] as const
            ).map(({ action, label }) => (
              <button
                key={action}
                className="block w-full px-3 py-1.5 text-left hover:bg-muted"
                onClick={() => {
                  movePhotoLayer(menu.photoId, action)
                  setMenu(null)
                }}
              >
                {label}
              </button>
            ))}
            <div className="my-1 border-t" />
            <button
              className="flex w-full items-center justify-between px-3 py-1.5 text-left text-destructive hover:bg-muted"
              onClick={() => {
                removePhoto(menu.photoId)
                setSelectedId(null)
                setMenu(null)
              }}
            >
              刪除
              <span className="text-[11px] text-muted-foreground">Delete</span>
            </button>
          </div>,
          window.document.body
        )}

      {cropPhotoId && (
        <PhotoCropDialog photoId={cropPhotoId} onClose={() => setCropPhotoId(null)} />
      )}
    </>
  )
}
