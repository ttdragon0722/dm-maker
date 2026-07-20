import { useEffect, useMemo, useRef, useState } from 'react'
import { ZoomIn, ZoomOut, Maximize } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { useDmStore } from '@/store/dm-store'
import { getTemplate } from '@/templates/registry'
import { ExportToolbar } from '@/features/export/ExportToolbar'
import { PhotoEditLayer } from './PhotoEditLayer'

const ZOOM_STEPS = [0.25, 0.33, 0.5, 0.67, 0.75, 1, 1.25, 1.5, 2]
const ZOOM_MIN = 0.1
const ZOOM_MAX = 2

const clampZoom = (value: number): number => Math.min(Math.max(value, ZOOM_MIN), ZOOM_MAX)

/** 右側主預覽區：工具列（縮放、輸出）＋可捲動的 DM 畫布；Ctrl+滾輪縮放預覽 */
export function PreviewPane() {
  const document = useDmStore((s) => s.document)
  const selectedPhotoId = useDmStore((s) => s.selectedPhotoId)
  const photoRevealNonce = useDmStore((s) => s.photoRevealNonce)
  const canvasRef = useRef<HTMLDivElement | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const [zoom, setZoom] = useState(0.67)

  const template = useMemo(
    () => (document ? getTemplate(document.templateId) : null),
    [document?.templateId]
  )

  // Ctrl+滾輪縮放：React 的 wheel 事件是 passive 監聽，preventDefault 無效，
  // 須自行掛非 passive 監聽才能攔下瀏覽器預設的頁面縮放
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const handleWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return
      event.preventDefault()
      setZoom((current) => clampZoom(current * Math.exp(-event.deltaY * 0.0015)))
    }
    el.addEventListener('wheel', handleWheel, { passive: false })
    return () => el.removeEventListener('wheel', handleWheel)
  }, [])

  // 側欄圖層清單點選照片（revealPhoto 遞增 nonce）時，把該照片平滑捲到畫面中央
  useEffect(() => {
    if (photoRevealNonce === 0) return
    const scroller = scrollRef.current
    const canvas = canvasRef.current
    const photo = document?.photos.find((item) => item.id === selectedPhotoId)
    if (!scroller || !canvas || !photo) return

    const scrollerRect = scroller.getBoundingClientRect()
    const canvasRect = canvas.getBoundingClientRect()
    // 畫布已套 scale(zoom)，照片的畫布座標要乘上 zoom 才是畫面上的位移
    const centerX = canvasRect.left - scrollerRect.left + (photo.x + photo.width / 2) * zoom
    const centerY = canvasRect.top - scrollerRect.top + (photo.y + photo.height / 2) * zoom
    scroller.scrollTo({
      left: scroller.scrollLeft + centerX - scroller.clientWidth / 2,
      top: scroller.scrollTop + centerY - scroller.clientHeight / 2,
      behavior: 'smooth'
    })
  }, [photoRevealNonce])

  const stepZoom = (direction: -1 | 1) => {
    setZoom((current) => {
      const index = ZOOM_STEPS.findIndex((step) => Math.abs(step - current) < 0.01)
      const base = index >= 0 ? index : ZOOM_STEPS.findIndex((step) => step > current)
      const next = Math.min(Math.max((index >= 0 ? index : base) + direction, 0), ZOOM_STEPS.length - 1)
      return ZOOM_STEPS[next]
    })
  }

  const canvasWidth = template?.width ?? 0

  const fitWidth = () => {
    if (!canvasWidth || !scrollRef.current) return
    const available = scrollRef.current.clientWidth - 48
    setZoom(clampZoom(available / canvasWidth))
  }

  return (
    <div className="flex h-full flex-1 flex-col overflow-hidden">
      {/* 工具列 */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b bg-background px-3">
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" onClick={() => stepZoom(-1)} title="縮小">
            <ZoomOut />
          </Button>
          <span className="w-12 text-center text-xs tabular-nums text-muted-foreground">
            {Math.round(zoom * 100)}%
          </span>
          <Button size="icon" variant="ghost" onClick={() => stepZoom(1)} title="放大">
            <ZoomIn />
          </Button>
          <Button size="icon" variant="ghost" onClick={fitWidth} title="符合寬度">
            <Maximize />
          </Button>
          <Separator orientation="vertical" className="mx-2 h-6" />
          {template && (
            <span className="text-xs text-muted-foreground">
              版型：{template.name}｜Ctrl+滾輪縮放
            </span>
          )}
        </div>
        <ExportToolbar canvasRef={canvasRef} />
      </div>

      {/* 畫布 */}
      <div ref={scrollRef} className="flex-1 overflow-auto bg-neutral-200/70 p-6">
        {document && template ? (
          <div
            style={{
              width: canvasWidth * zoom,
              margin: '0 auto'
            }}
          >
            <div
              className="relative"
              style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}
            >
              {/* 明確給畫布寬度：html-to-image 以此節點的 clientWidth 決定輸出尺寸，
                  不能讓它繼承外層（已乘上 zoom 的）容器寬度，否則輸出會被裁切 */}
              <div ref={canvasRef} className="shadow-xl" style={{ width: canvasWidth }}>
                <template.Layout doc={document} />
              </div>
              {/* 照片編輯層放 canvasRef 之外：輸出截圖不會拍到選取框與控點 */}
              <PhotoEditLayer zoom={zoom} />
            </div>
          </div>
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            匯入 Excel 後，DM 預覽會顯示在這裡
          </div>
        )}
      </div>
    </div>
  )
}
