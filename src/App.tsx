import { useState, type ComponentType } from 'react'
import { CreditCard, FileSpreadsheet, Home, Images, Move } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ScrollArea } from '@/components/ui/scroll-area'
import { HeroPage } from '@/features/hero/HeroPage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { ImportPanel } from '@/features/import/ImportPanel'
import { CardConfigPanel } from '@/features/card-config/CardConfigPanel'
import { PositionPanel } from '@/features/position/PositionPanel'
import { AgentPhotosPanel } from '@/features/agent-photos/AgentPhotosPanel'
import { PreviewPane } from '@/features/preview/PreviewPane'

type AppPage = 'hero' | 'editor' | 'settings'
type SidebarView = 'import' | 'card' | 'position' | 'photos'

const ACTIVITY_ITEMS: { view: SidebarView; label: string; Icon: typeof FileSpreadsheet }[] = [
  { view: 'import', label: '匯入', Icon: FileSpreadsheet },
  { view: 'card', label: '卡片', Icon: CreditCard },
  { view: 'position', label: '位置', Icon: Move },
  { view: 'photos', label: '業務照片', Icon: Images }
]

const SIDEBAR_PANELS: Record<SidebarView, ComponentType> = {
  import: ImportPanel,
  card: CardConfigPanel,
  position: PositionPanel,
  photos: AgentPhotosPanel
}

/** 入口路由：Hero 首頁｜設定頁｜主編輯頁（VSCode 式三欄：活動列｜側欄面板｜預覽） */
export default function App() {
  const [page, setPage] = useState<AppPage>('hero')
  const [view, setView] = useState<SidebarView>('import')

  if (page === 'hero') {
    return (
      <HeroPage
        onOpenEditor={() => setPage('editor')}
        onOpenSettings={() => setPage('settings')}
      />
    )
  }

  if (page === 'settings') {
    return <SettingsPage onBack={() => setPage('hero')} />
  }

  const SidebarPanel = SIDEBAR_PANELS[view]

  return (
    <div className="flex h-full overflow-hidden">
      {/* 活動列 */}
      <nav className="flex w-14 shrink-0 flex-col items-center gap-1 border-r bg-muted/40 py-2">
        {ACTIVITY_ITEMS.map(({ view: itemView, label, Icon }) => (
          <button
            key={itemView}
            onClick={() => setView(itemView)}
            title={label}
            className={cn(
              'flex w-full flex-col items-center gap-0.5 rounded-md py-2 text-[11px] transition-colors',
              view === itemView
                ? 'text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Icon
              className={cn('size-5', view === itemView && 'stroke-[2.5]')}
              aria-hidden
            />
            {label}
          </button>
        ))}
        {/* 回首頁固定在活動列左下角 */}
        <button
          onClick={() => setPage('hero')}
          title="回首頁"
          className="mt-auto flex w-full flex-col items-center gap-0.5 rounded-md py-2 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <Home className="size-5" aria-hidden />
          首頁
        </button>
      </nav>

      {/* 側欄 */}
      <aside className="w-80 shrink-0 border-r bg-background">
        <ScrollArea className="h-full">
          <SidebarPanel />
        </ScrollArea>
      </aside>

      {/* 預覽主區 */}
      <main className="min-w-0 flex-1">
        <PreviewPane />
      </main>
    </div>
  )
}
