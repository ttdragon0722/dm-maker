import { useEffect, useState } from 'react'
import { RotateCcw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { CardBlockKey, CardTextKey } from '@/domain/types'
import {
  CARD_FONT_SIZE_LIMITS,
  CARD_IMAGE_HEIGHT_LIMITS,
  DEFAULT_CARD_CONFIG,
  DEFAULT_CARD_FONT_SIZES
} from '@/domain/dm-factory'
import { useDmStore } from '@/store/dm-store'
import { PropertyCard } from '@/templates/weekly-deal/PropertyCard'

const BLOCK_LABELS: Record<CardBlockKey, string> = {
  displayNo: '編號角標',
  code: '物件編號',
  name: '物件名稱',
  address: '地址',
  sizePing: '坪數',
  propertyType: '型態',
  rooms: '房/廳/衛',
  priceOld: '原價',
  priceNew: '現價',
  image: '物件照片'
}

/** 預覽卡片渲染寬度 ≈ DM 上實際的卡片欄寬 */
const SAMPLE_CARD_WIDTH = 374

interface CardTextDialogProps {
  open: boolean
  onClose: () => void
}

/** 編輯卡片視窗：點選示意卡片上的區塊——文字區塊設定字級（px）、物件照片設定顯示高度 */
export function CardTextDialog({ open, onClose }: CardTextDialogProps) {
  const document = useDmStore((s) => s.document)
  const updateCardFontSize = useDmStore((s) => s.updateCardFontSize)
  const updateCardConfig = useDmStore((s) => s.updateCardConfig)
  const [selected, setSelected] = useState<CardBlockKey | null>(null)

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open || !document) return null

  const sampleBlock = document.blocks.find((block) => block.kind === 'property-card')

  const handleSizeChange = (raw: string) => {
    if (!selected) return
    if (selected === 'image') {
      if (raw === '') {
        updateCardConfig({ imageHeight: DEFAULT_CARD_CONFIG.imageHeight })
        return
      }
      const parsed = Number(raw)
      if (Number.isNaN(parsed)) return
      updateCardConfig({ imageHeight: parsed })
      return
    }
    if (raw === '') {
      updateCardFontSize(selected, DEFAULT_CARD_FONT_SIZES[selected])
      return
    }
    const parsed = Number(raw)
    if (Number.isNaN(parsed)) return
    updateCardFontSize(selected, parsed)
  }

  const resetSelected = () => {
    if (!selected) return
    if (selected === 'image') {
      updateCardConfig({ imageHeight: DEFAULT_CARD_CONFIG.imageHeight })
      return
    }
    updateCardFontSize(selected, DEFAULT_CARD_FONT_SIZES[selected])
  }

  const resetAll = () => {
    for (const key of Object.keys(DEFAULT_CARD_FONT_SIZES) as CardTextKey[]) {
      updateCardFontSize(key, DEFAULT_CARD_FONT_SIZES[key])
    }
    updateCardConfig({ imageHeight: DEFAULT_CARD_CONFIG.imageHeight })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-[680px] max-w-full flex-col rounded-lg border bg-background shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* 標題列 */}
        <div className="flex shrink-0 items-center justify-between border-b px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold">編輯卡片</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              點選左側卡片上的文字或照片區塊，個別設定大小；改動套用到所有卡片。
            </p>
          </div>
          <Button size="icon" variant="ghost" onClick={onClose} title="關閉">
            <X />
          </Button>
        </div>

        {/* 內容 */}
        <div className="flex min-h-0 flex-1 gap-4 p-4">
          {/* 示意卡片（可點選） */}
          <div className="min-h-0 flex-1 overflow-auto rounded-md bg-neutral-200/70 p-4">
            {sampleBlock ? (
              <div style={{ width: SAMPLE_CARD_WIDTH, margin: '0 auto' }}>
                <PropertyCard
                  property={sampleBlock.property}
                  config={document.cardConfig}
                  onSelectText={setSelected}
                  selectedTextKey={selected}
                />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">目前沒有物件卡片可供預覽。</p>
            )}
          </div>

          {/* 設定欄 */}
          <div className="flex w-52 shrink-0 flex-col gap-3">
            {selected ? (
              (() => {
                const isImage = selected === 'image'
                const limits = isImage ? CARD_IMAGE_HEIGHT_LIMITS : CARD_FONT_SIZE_LIMITS
                const defaultValue = isImage
                  ? DEFAULT_CARD_CONFIG.imageHeight
                  : DEFAULT_CARD_FONT_SIZES[selected]
                const currentValue = isImage
                  ? document.cardConfig.imageHeight
                  : document.cardConfig.fontSizes[selected]
                return (
                  <>
                    <div>
                      <h3 className="text-sm font-semibold">{BLOCK_LABELS[selected]}</h3>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        預設 {defaultValue}px
                      </p>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="card-block-size" className="text-sm">
                        {isImage ? '顯示高度（px）' : '字級（px）'}
                      </Label>
                      <Input
                        id="card-block-size"
                        type="number"
                        step={1}
                        min={limits.min}
                        max={limits.max}
                        value={currentValue}
                        onChange={(event) => handleSizeChange(event.target.value)}
                      />
                      <p className="text-[11px] text-muted-foreground">
                        範圍 {limits.min}–{limits.max}px
                        {isImage
                          ? '，套用到所有卡片的照片顯示區域。'
                          : '；最終大小會再乘上「卡片」面板的整體文字大小（%）。'}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" className="self-start" onClick={resetSelected}>
                      <RotateCcw /> 重設此區塊
                    </Button>
                  </>
                )
              })()
            ) : (
              <p className="text-xs text-muted-foreground">
                尚未選取區塊。點選左側卡片上任一文字或照片（虛線框）即可設定；已關閉顯示的元素不會出現在卡片上。
              </p>
            )}

            <div className="mt-auto">
              <Button size="sm" variant="ghost" onClick={resetAll}>
                全部重設為預設值
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
