import { ArrowDown, ArrowUp, ImagePlus, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { useDmStore } from '@/store/dm-store'
import { AssetDropZone } from '@/features/assets/AssetDropZone'
import { useAssetLibrary } from '@/features/assets/use-asset-library'
import { DEFAULT_PROMO_IMAGE } from '@/templates/weekly-deal/PromoBlock'
import type { PromoBlock } from '@/domain/types'

/** 宣傳區塊（指定代尋開發）設定：開關、在版面中的位置、以及要插入的成圖。
 *  成圖來自素材庫 promos 分類，可複選匯入或拖曳進來；未選時用內建預設圖 */
export function PromoSettings({ promo }: { promo: PromoBlock }) {
  const updatePromo = useDmStore((s) => s.updatePromo)
  const movePromo = useDmStore((s) => s.movePromo)
  const { assets, status, busy, importViaDialog, importFiles } = useAssetLibrary('promos')

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Label htmlFor="promo-enabled" className="text-xs">
          宣傳區塊（指定代尋開發）
        </Label>
        <Switch
          id="promo-enabled"
          checked={promo.enabled}
          onCheckedChange={(enabled) => updatePromo({ enabled })}
        />
      </div>

      <div className="flex items-center gap-2">
        <Label className="text-xs text-muted-foreground">調整位置</Label>
        <Button size="sm" variant="outline" onClick={() => movePromo(-1)} disabled={!promo.enabled}>
          <ArrowUp /> 往前
        </Button>
        <Button size="sm" variant="outline" onClick={() => movePromo(1)} disabled={!promo.enabled}>
          <ArrowDown /> 往後
        </Button>
      </div>

      <AssetDropZone
        onFiles={importFiles}
        hint="放開以匯入宣傳圖"
        className={cn('flex flex-col gap-2', !promo.enabled && 'pointer-events-none opacity-50')}
      >
        <div className="flex items-center justify-between">
          <Label className="text-xs text-muted-foreground">宣傳圖（點選即套用）</Label>
          <Button size="sm" variant="ghost" onClick={() => void importViaDialog()} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : <ImagePlus />} 匯入
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <PromoImageOption
            src={DEFAULT_PROMO_IMAGE}
            label="預設圖"
            selected={promo.imageDataUrl === null}
            onSelect={() => updatePromo({ imageDataUrl: null })}
          />
          {assets.map((asset) => (
            <PromoImageOption
              key={asset.fileName}
              src={asset.dataUrl}
              label={asset.fileName}
              selected={promo.imageDataUrl === asset.dataUrl}
              onSelect={() => updatePromo({ imageDataUrl: asset.dataUrl })}
            />
          ))}
        </div>

        {assets.length === 0 && (
          <p className="rounded-md border border-dashed p-2 text-xs text-muted-foreground">
            想換成自己的成圖，按「匯入」或直接把圖片拖曳到這裡。
          </p>
        )}
        {status && <p className="text-xs text-muted-foreground">{status}</p>}
      </AssetDropZone>
    </div>
  )
}

function PromoImageOption({
  src,
  label,
  selected,
  onSelect
}: {
  src: string
  label: string
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      title={label}
      onClick={onSelect}
      className={cn(
        'overflow-hidden rounded-md border transition-colors hover:border-primary/60',
        selected && 'border-primary ring-2 ring-primary/30'
      )}
    >
      <img src={src} alt={label} className="block w-full bg-muted object-contain" />
      <span className="block truncate px-1 py-0.5 text-[10px] text-muted-foreground">{label}</span>
    </button>
  )
}
