import { useState } from 'react'
import { FileSpreadsheet, FolderOpen, ImageOff, ImageIcon } from 'lucide-react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useDmStore } from '@/store/dm-store'
import { PromoSettings } from '@/features/promo/PromoSettings'
import { useImportExcel } from './use-import-excel'
import { CardEditor } from './CardEditor'

/** 匯入面板：讀 Excel、選圖片資料夾、匯入結果與缺圖清單；
 *  物件清單可展開編輯各卡片內容，並提供宣傳區塊的開關與位置 */
export function ImportPanel() {
  const document = useDmStore((s) => s.document)
  const rowErrors = useDmStore((s) => s.rowErrors)
  const excelFilePath = useDmStore((s) => s.excelFilePath)
  const imagesDir = useDmStore((s) => s.imagesDir)
  const applyImages = useDmStore((s) => s.applyImages)
  const { importExcel, busy: importBusy } = useImportExcel()
  const [status, setStatus] = useState<string | null>(null)
  const [imagesBusy, setImagesBusy] = useState(false)
  const busy = importBusy || imagesBusy

  const cards = document?.blocks.filter((b) => b.kind === 'property-card') ?? []
  const promo = document?.blocks.find((b) => b.kind === 'promo')

  const handleImportExcel = async () => {
    setStatus(null)
    const outcome = await importExcel()
    if (outcome.status !== 'canceled') setStatus(outcome.message)
  }

  const handlePickImages = async () => {
    if (!document) return
    setImagesBusy(true)
    setStatus(null)
    try {
      const fileKeys = cards.map((b) => (b.kind === 'property-card' ? b.property.fileKey : ''))
      const result = await window.api.pickImagesFolder(fileKeys)
      if (result.canceled) return
      if ('error' in result) {
        setStatus(result.error)
        return
      }
      applyImages(result.dir, result.images)
      const matched = Object.keys(result.images).length
      setStatus(`圖片對應完成：${matched}/${cards.length} 張`)
    } catch (error) {
      setStatus(`讀取圖片發生錯誤：${error instanceof Error ? error.message : String(error)}`)
    } finally {
      setImagesBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <div>
        <h2 className="text-sm font-semibold">匯入資料</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          1. 匯入案源 Excel　2. 選擇圖片資料夾（依「檔名」欄自動對應）
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Button onClick={handleImportExcel} disabled={busy}>
          <FileSpreadsheet /> 匯入 Excel 檔案
        </Button>
        <Button onClick={handlePickImages} disabled={busy || !document} variant="outline">
          <FolderOpen /> 選擇圖片資料夾
        </Button>
      </div>

      {status && <p className="text-xs text-muted-foreground">{status}</p>}

      {excelFilePath && (
        <p className="break-all text-xs text-muted-foreground">Excel：{excelFilePath}</p>
      )}
      {imagesDir && <p className="break-all text-xs text-muted-foreground">圖片：{imagesDir}</p>}

      {rowErrors.length > 0 && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 p-2">
          <p className="text-xs font-semibold text-destructive">部分資料列無法匯入：</p>
          <ul className="mt-1 flex flex-col gap-0.5">
            {rowErrors.map((error) => (
              <li key={error.rowNumber} className="text-xs text-destructive">
                第 {error.rowNumber} 列：{error.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {promo && promo.kind === 'promo' && (
        <>
          <Separator />
          <PromoSettings promo={promo} />
        </>
      )}

      {cards.length > 0 && (
        <>
          <Separator />
          <div className="flex flex-col gap-1.5">
            <h3 className="text-xs font-semibold text-muted-foreground">
              物件清單（{cards.length}）：展開可編輯卡片內容
            </h3>
            <Accordion type="multiple">
              {cards.map(
                (block) =>
                  block.kind === 'property-card' && (
                    <AccordionItem key={block.id} value={block.id}>
                      <AccordionTrigger className="py-2 text-xs">
                        <div className="flex min-w-0 flex-1 items-center justify-between gap-2 pr-2">
                          <span className="truncate font-medium">
                            {block.property.displayNo}｜{block.property.name}
                          </span>
                          {block.property.imageDataUrl ? (
                            <Badge variant="secondary" className="shrink-0 gap-1">
                              <ImageIcon className="size-3" /> 有圖
                            </Badge>
                          ) : (
                            <Badge variant="destructive" className="shrink-0 gap-1">
                              <ImageOff className="size-3" /> 缺圖
                            </Badge>
                          )}
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <CardEditor block={block} />
                      </AccordionContent>
                    </AccordionItem>
                  )
              )}
            </Accordion>
          </div>
        </>
      )}
    </div>
  )
}
