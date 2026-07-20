import { useState } from 'react'
import { FileSpreadsheet, Loader2, Settings, type LucideIcon } from 'lucide-react'
import { useDmStore } from '@/store/dm-store'
import { useImportExcel } from '@/features/import/use-import-excel'

interface HeroAction {
  id: string
  title: string
  description: string
  Icon: LucideIcon
  onSelect: () => void
}

interface HeroPageProps {
  onOpenEditor: () => void
  onOpenSettings: () => void
}

/** 程式入口頁：大按鈕導向各功能；新增功能＝在 actions 陣列加一項 */
export function HeroPage({ onOpenEditor, onOpenSettings }: HeroPageProps) {
  const document = useDmStore((s) => s.document)
  const { importExcel, busy } = useImportExcel()
  const [error, setError] = useState<string | null>(null)

  const handleNewExcel = async () => {
    setError(null)
    const outcome = await importExcel()
    if (outcome.status === 'ok') onOpenEditor()
    else if (outcome.status === 'error') setError(outcome.message)
  }

  const actions: HeroAction[] = [
    {
      id: 'new-excel',
      title: '新增 Excel',
      description: '匯入新進案源，開始製作 DM',
      Icon: FileSpreadsheet,
      onSelect: () => void handleNewExcel()
    },
    {
      id: 'settings',
      title: '設定',
      description: '素材庫與業務照片管理',
      Icon: Settings,
      onSelect: onOpenSettings
    }
  ]

  return (
    <div className="flex h-full flex-col items-center justify-center gap-10 bg-muted/30 p-8">
      <div className="text-center">
        <h1 className="text-4xl font-black tracking-tight">DM Maker</h1>
        <p className="mt-2 text-sm text-muted-foreground">房仲案源 DM 製作工具</p>
      </div>

      <div className="grid w-full max-w-2xl grid-cols-2 gap-5">
        {actions.map(({ id, title, description, Icon, onSelect }) => (
          <button
            key={id}
            onClick={onSelect}
            disabled={busy}
            className="group flex flex-col items-center gap-4 rounded-2xl border bg-background p-10 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md disabled:pointer-events-none disabled:opacity-60"
          >
            {busy && id === 'new-excel' ? (
              <Loader2 className="size-12 animate-spin text-primary" aria-hidden />
            ) : (
              <Icon
                className="size-12 text-muted-foreground transition-colors group-hover:text-primary"
                strokeWidth={1.5}
                aria-hidden
              />
            )}
            <div className="text-center">
              <div className="text-lg font-semibold">{title}</div>
              <div className="mt-1 text-xs text-muted-foreground">{description}</div>
            </div>
          </button>
        ))}
      </div>

      {error && <p className="max-w-md text-center text-sm text-destructive">{error}</p>}

      {document && (
        <button
          onClick={onOpenEditor}
          className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          繼續編輯上次匯入的 DM →
        </button>
      )}
    </div>
  )
}
