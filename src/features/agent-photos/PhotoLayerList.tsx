import { useState } from 'react'
import { ChevronDown, ChevronUp, Replace, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useDmStore } from '@/store/dm-store'
import { cn } from '@/lib/utils'
import { PhotoReplaceDialog } from './PhotoReplaceDialog'

/** 畫布照片的圖層清單（上為最前面）：點擊選取並讓預覽平滑捲動到該照片；
 *  每列可換圖（保持位置不變）、上下移層、刪除 */
export function PhotoLayerList() {
  const photos = useDmStore((s) => s.document?.photos ?? [])
  const selectedPhotoId = useDmStore((s) => s.selectedPhotoId)
  const revealPhoto = useDmStore((s) => s.revealPhoto)
  const movePhotoLayer = useDmStore((s) => s.movePhotoLayer)
  const removePhoto = useDmStore((s) => s.removePhoto)
  const [replacePhotoId, setReplacePhotoId] = useState<string | null>(null)

  if (photos.length === 0) return null

  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="text-xs font-semibold text-muted-foreground">
        圖層（上為最前面）：點擊可在預覽中定位
      </h3>
      {[...photos].reverse().map((photo, index) => (
        <div
          key={photo.id}
          data-photo-layer-item=""
          role="button"
          tabIndex={0}
          onClick={() => revealPhoto(photo.id)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              revealPhoto(photo.id)
            }
          }}
          className={cn(
            'flex cursor-pointer items-center gap-2 rounded-md border p-1.5 transition-colors hover:bg-muted/60',
            photo.id === selectedPhotoId && 'border-primary bg-primary/5'
          )}
        >
          <img src={photo.dataUrl} alt="" className="h-10 w-8 rounded bg-muted object-cover" />
          <span className="flex-1 text-xs text-muted-foreground">
            圖層 {photos.length - index}
          </span>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            title="更換圖片（位置不變）"
            onClick={(event) => {
              event.stopPropagation()
              setReplacePhotoId(photo.id)
            }}
          >
            <Replace />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            title="上移一層"
            onClick={(event) => {
              event.stopPropagation()
              movePhotoLayer(photo.id, 'up')
            }}
          >
            <ChevronUp />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            title="下移一層"
            onClick={(event) => {
              event.stopPropagation()
              movePhotoLayer(photo.id, 'down')
            }}
          >
            <ChevronDown />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-destructive"
            title="刪除"
            onClick={(event) => {
              event.stopPropagation()
              removePhoto(photo.id)
            }}
          >
            <Trash2 />
          </Button>
        </div>
      ))}

      {replacePhotoId && (
        <PhotoReplaceDialog photoId={replacePhotoId} onClose={() => setReplacePhotoId(null)} />
      )}
    </div>
  )
}
