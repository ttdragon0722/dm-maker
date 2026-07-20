import { ImagePlus, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { useDmStore } from '@/store/dm-store'
import { createPhoto } from '@/domain/photo'
import { getTemplate } from '@/templates/registry'
import { AssetDropZone } from '@/features/assets/AssetDropZone'
import { loadImageSize } from '@/features/assets/load-image'
import { useAssetLibrary } from '@/features/assets/use-asset-library'
import { PhotoLayerList } from './PhotoLayerList'
import type { AssetItem } from '@/shared/ipc-types'

/** 業務照片面板：顯示素材庫圖片，點擊插入 DM 畫布；可複選匯入或直接拖曳照片進來。
 *  插入後在預覽區點選照片：拖曳移動、四角控點縮放、方向鍵微調、雙擊編輯顯示區域、右鍵選單 */
export function AgentPhotosPanel() {
  const document = useDmStore((s) => s.document)
  const addPhoto = useDmStore((s) => s.addPhoto)
  const { assets, status, setStatus, busy, importViaDialog, importFiles } =
    useAssetLibrary('agents')

  const insertPhoto = async (asset: AssetItem) => {
    if (!document) return
    const template = getTemplate(document.templateId)
    try {
      const { naturalWidth, naturalHeight } = await loadImageSize(asset.dataUrl)
      addPhoto(createPhoto(asset.dataUrl, naturalWidth, naturalHeight, template?.width ?? 0))
    } catch {
      setStatus(`無法載入圖片：${asset.fileName}`)
    }
  }

  if (!document) {
    return (
      <p className="p-4 text-sm text-muted-foreground">請先在「匯入」頁籤匯入 Excel 案源檔案。</p>
    )
  }

  return (
    <AssetDropZone
      onFiles={importFiles}
      hint="放開以匯入照片到素材庫"
      className="flex flex-col gap-4 p-4"
    >
      <div>
        <h2 className="text-sm font-semibold">業務照片</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          點擊素材即插入 DM。插入後在預覽區點選照片：拖曳移動、拖曳四角縮放、方向鍵微調位置，雙擊可編輯顯示區域，右鍵可移層或刪除。
        </p>
      </div>

      <Button
        size="sm"
        variant="outline"
        className="self-start"
        onClick={() => void importViaDialog()}
        disabled={busy}
      >
        {busy ? <Loader2 className="animate-spin" /> : <ImagePlus />} 匯入新照片（可複選）
      </Button>

      {assets.length > 0 ? (
        <div className="grid grid-cols-3 gap-1.5">
          {assets.map((asset) => (
            <button
              key={asset.fileName}
              title={`插入 ${asset.fileName}`}
              onClick={() => void insertPhoto(asset)}
              className="overflow-hidden rounded-md border transition-colors hover:border-primary/60"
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
          素材庫還沒有照片。按「匯入新照片」或直接把照片拖曳到這個面板加入（會複製進素材庫供重複使用）。
        </p>
      )}

      {status && <p className="text-xs text-muted-foreground">{status}</p>}

      {document.photos.length > 0 && (
        <>
          <Separator />
          <PhotoLayerList />
        </>
      )}
    </AssetDropZone>
  )
}
