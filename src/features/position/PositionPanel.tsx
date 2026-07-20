import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { DmArrangement } from '@/domain/types'
import { ARRANGEMENT_LIMITS, DEFAULT_ARRANGEMENT } from '@/domain/arrangement'
import { useDmStore } from '@/store/dm-store'

const FIELDS: { key: keyof DmArrangement; label: string; hint: string }[] = [
  { key: 'x', label: 'X（左右間距）', hint: '卡片區距畫布左右邊緣的距離，越大卡片區越窄' },
  { key: 'y', label: 'Y（起始高度）', hint: '數值越大，卡片區越往下移' },
  { key: 'gap', label: '卡片間距', hint: '卡片之間的水平與垂直間隔' }
]

const STEP = 10

/** 位置面板：調整卡片區左右間距、起始高度與卡片間距 */
export function PositionPanel() {
  const document = useDmStore((s) => s.document)
  const updateArrangement = useDmStore((s) => s.updateArrangement)

  if (!document) {
    return (
      <p className="p-4 text-sm text-muted-foreground">請先在「匯入」頁籤匯入 Excel 案源檔案。</p>
    )
  }

  const handleChange = (key: keyof DmArrangement, raw: string) => {
    if (raw === '') {
      updateArrangement({ [key]: DEFAULT_ARRANGEMENT[key] })
      return
    }
    const parsed = Number(raw)
    if (Number.isNaN(parsed)) return
    updateArrangement({ [key]: parsed })
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <div>
        <h2 className="text-sm font-semibold">排列位置</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          調整卡片區的間距與起始高度（px，畫布座標），即時反映在預覽。
        </p>
      </div>

      {FIELDS.map(({ key, label, hint }) => (
        <div key={key} className="flex flex-col gap-1.5">
          <Label htmlFor={`arrange-${key}`} className="text-sm">
            {label}
          </Label>
          <Input
            id={`arrange-${key}`}
            type="number"
            step={STEP}
            min={ARRANGEMENT_LIMITS[key].min}
            max={ARRANGEMENT_LIMITS[key].max}
            value={document.arrangement[key]}
            onChange={(event) => handleChange(key, event.target.value)}
          />
          <p className="text-[11px] text-muted-foreground">
            {hint}（{ARRANGEMENT_LIMITS[key].min}–{ARRANGEMENT_LIMITS[key].max}）
          </p>
        </div>
      ))}

      <Button
        size="sm"
        variant="outline"
        className="self-start"
        onClick={() => updateArrangement({ ...DEFAULT_ARRANGEMENT })}
      >
        <RotateCcw /> 重設為預設值
      </Button>
    </div>
  )
}
