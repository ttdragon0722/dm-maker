import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ImagePlus, Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useDmStore } from '@/store/dm-store'
import { AssetDropZone } from '@/features/assets/AssetDropZone'
import { loadImageSize } from '@/features/assets/load-image'
import { useAssetLibrary } from '@/features/assets/use-asset-library'

interface PhotoReplaceDialogProps {
  photoId: string
  onClose: () => void
}

/** 換圖視窗：從素材庫挑另一張照片替換選定圖層。
 *  位置與寬度保持不變（框高依新圖比例重算），方便直接比較不同人像的效果 */
export function PhotoReplaceDialog({ photoId, onClose }: PhotoReplaceDialogProps) {
  const photo = useDmStore((s) => s.document?.photos.find((p) => p.id === photoId) ?? null)
  const replacePhotoImage = useDmStore((s) => s.replacePhotoImage)
  const { assets, status, setStatus, busy, importViaDialog, importFiles } =
    useAssetLibrary('agents')
  const [replacing, setReplacing] = useState(false)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  // 圖層被刪除時自動關閉
  useEffect(() => {
    if (!photo) onClose()
  }, [photo, onClose])

  if (!photo) return null

  const handleReplace = async (dataUrl: string, fileName: string) => {
    if (dataUrl === photo.dataUrl) {
      onClose()
      return
    }
    setReplacing(true)
    try {
      const { naturalWidth, naturalHeight } = await loadImageSize(dataUrl)
      replacePhotoImage(photo.id, dataUrl, naturalWidth, naturalHeight)
      onClose()
    } catch {
      setStatus(`無法載入圖片：${fileName}`)
    } finally {
      setReplacing(false)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-[560px] max-w-[90vw] flex-col rounded-lg border bg-background shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-6 border-b px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold">更換圖片</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              點選要換上的照片。位置與寬度會保持不變，框高依新圖比例自動調整。
            </p>
          </div>
          <Button size="icon" variant="ghost" onClick={onClose} title="關閉">
            <X />
          </Button>
        </div>

        <AssetDropZone
          onFiles={importFiles}
          hint="放開以匯入照片到素材庫"
          className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">目前圖片</span>
              <img
                src={photo.dataUrl}
                alt=""
                className="h-12 w-10 rounded border bg-muted object-cover"
              />
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void importViaDialog()}
              disabled={busy}
            >
              {busy ? <Loader2 className="animate-spin" /> : <ImagePlus />} 匯入新照片
            </Button>
          </div>

          {assets.length > 0 ? (
            <div className="grid grid-cols-4 gap-2">
              {assets.map((asset) => (
                <button
                  key={asset.fileName}
                  type="button"
                  title={asset.fileName}
                  disabled={replacing}
                  onClick={() => void handleReplace(asset.dataUrl, asset.fileName)}
                  className={cn(
                    'overflow-hidden rounded-md border transition-colors hover:border-primary/60',
                    asset.dataUrl === photo.dataUrl && 'border-primary ring-2 ring-primary/30'
                  )}
                >
                  <img
                    src={asset.dataUrl}
                    alt={asset.fileName}
                    className="aspect-[3/4] w-full bg-muted object-contain"
                  />
                </button>
              ))}
            </div>
          ) : (
            <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
              素材庫還沒有照片。按「匯入新照片」或直接把照片拖曳進來。
            </p>
          )}

          {status && <p className="text-xs text-muted-foreground">{status}</p>}
        </AssetDropZone>
      </div>
    </div>,
    window.document.body
  )
}
