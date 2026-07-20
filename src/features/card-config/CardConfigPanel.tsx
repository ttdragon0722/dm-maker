import { useState } from 'react'
import { Type } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import type { DmCardConfig } from '@/domain/types'
import { CARD_FONT_SCALE_LIMITS } from '@/domain/dm-factory'
import { useDmStore } from '@/store/dm-store'
import { CardTextDialog } from './CardTextDialog'

type CardToggleKey = Exclude<keyof DmCardConfig, 'fontScale' | 'fontSizes' | 'imageHeight'>

const CARD_ELEMENTS: { key: CardToggleKey; label: string; hint?: string }[] = [
  { key: 'showDisplayNo', label: '編號角標' },
  { key: 'showCode', label: '物件編號' },
  { key: 'showAddress', label: '地址' },
  { key: 'showSizePing', label: '建物登記坪數' },
  { key: 'showPropertyType', label: '型態' },
  { key: 'showPriceOld', label: '原價（劃線價）' },
  { key: 'showRooms', label: '房/廳/衛', hint: '資料缺漏的欄位會自動略過' },
  { key: 'showDivider', label: '分隔線', hint: '地址下方的虛線分隔線' }
]

/** 編輯卡片面板：控制所有卡片共用的元素顯示開關 */
export function CardConfigPanel() {
  const document = useDmStore((s) => s.document)
  const updateCardConfig = useDmStore((s) => s.updateCardConfig)
  const [textDialogOpen, setTextDialogOpen] = useState(false)

  if (!document) {
    return (
      <p className="p-4 text-sm text-muted-foreground">請先在「匯入」頁籤匯入 Excel 案源檔案。</p>
    )
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <div>
        <h2 className="text-sm font-semibold">編輯卡片</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          設定卡面顯示的元素，套用到所有卡片。物件名稱、照片與現價為必要元素。
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {CARD_ELEMENTS.map(({ key, label, hint }) => (
          <div key={key} className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <Label htmlFor={`card-${key}`} className="text-sm">
                {label}
              </Label>
              {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
            </div>
            <Switch
              id={`card-${key}`}
              checked={document.cardConfig[key]}
              onCheckedChange={(checked) => updateCardConfig({ [key]: checked })}
            />
          </div>
        ))}
      </div>

      <Separator />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="card-font-scale" className="text-sm">
          文字大小（%）
        </Label>
        <Input
          id="card-font-scale"
          type="number"
          step={5}
          min={CARD_FONT_SCALE_LIMITS.min * 100}
          max={CARD_FONT_SCALE_LIMITS.max * 100}
          value={Math.round(document.cardConfig.fontScale * 100)}
          onChange={(event) => {
            if (event.target.value === '') {
              updateCardConfig({ fontScale: 1 })
              return
            }
            const parsed = Number(event.target.value)
            if (Number.isNaN(parsed)) return
            updateCardConfig({ fontScale: parsed / 100 })
          }}
        />
        <p className="text-[11px] text-muted-foreground">
          等比縮放卡面所有文字（{CARD_FONT_SCALE_LIMITS.min * 100}–
          {CARD_FONT_SCALE_LIMITS.max * 100}%），100% 為原始大小。
        </p>
      </div>

      <Button size="sm" variant="outline" onClick={() => setTextDialogOpen(true)}>
        <Type /> 編輯卡片文字…
      </Button>
      <p className="-mt-2 text-[11px] text-muted-foreground">
        開啟視窗後點選卡片上的文字區塊，可個別設定字級。
      </p>

      <CardTextDialog open={textDialogOpen} onClose={() => setTextDialogOpen(false)} />
    </div>
  )
}
