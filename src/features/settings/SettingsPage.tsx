import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, FolderOpen, ImagePlus, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import type { AppSettings, AssetItem } from '@/shared/ipc-types'

interface SettingsPageProps {
  onBack: () => void
}

/** 設定頁：素材庫資料夾（使用者自選，可放雲端同步空間）與業務照片管理 */
export function SettingsPage({ onBack }: SettingsPageProps) {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [agentPhotos, setAgentPhotos] = useState<AssetItem[]>([])
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const loaded = await window.api.getSettings()
      setSettings(loaded)
      if (!loaded.assetsLibraryDir) {
        setAgentPhotos([])
        return
      }
      const list = await window.api.listAssets('agents')
      if (list.ok) setAgentPhotos(list.assets)
      else setStatus(list.error)
    } catch (error) {
      setStatus(`讀取設定失敗：${error instanceof Error ? error.message : String(error)}`)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const handlePickLibraryDir = async () => {
    setBusy(true)
    setStatus(null)
    try {
      const result = await window.api.pickAssetsLibraryDir()
      if (result.canceled) return
      if ('error' in result) {
        setStatus(result.error)
        return
      }
      setStatus(`素材庫已設為：${result.dir}`)
      await refresh()
    } catch (error) {
      setStatus(`設定素材庫失敗：${error instanceof Error ? error.message : String(error)}`)
    } finally {
      setBusy(false)
    }
  }

  const handleImportPhoto = async () => {
    setBusy(true)
    setStatus(null)
    try {
      const result = await window.api.importAsset('agents')
      if (result.canceled) return
      if ('error' in result) {
        setStatus(result.error)
        return
      }
      setStatus(
        `已匯入 ${result.assets.length} 張照片：${result.assets.map((a) => a.fileName).join('、')}`
      )
      await refresh()
    } catch (error) {
      setStatus(`匯入照片失敗：${error instanceof Error ? error.message : String(error)}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col gap-6 overflow-y-auto p-8">
      <div className="flex items-center gap-3">
        <Button size="icon" variant="ghost" onClick={onBack} title="回首頁">
          <ArrowLeft />
        </Button>
        <h1 className="text-xl font-bold">設定</h1>
      </div>

      <section className="flex flex-col gap-3 rounded-xl border p-5">
        <div>
          <h2 className="text-sm font-semibold">素材庫資料夾</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            可重複使用的素材（如業務照片）會集中存放在此資料夾。建議選擇雲端同步資料夾（如
            OneDrive、Google Drive），即可跨機共用。
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={handlePickLibraryDir} disabled={busy} variant="outline">
            <FolderOpen /> 選擇資料夾
          </Button>
          <span className="break-all text-xs text-muted-foreground">
            {settings?.assetsLibraryDir ?? '尚未設定'}
          </span>
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border p-5">
        <div>
          <h2 className="text-sm font-semibold">業務照片</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            匯入的照片會複製到素材庫的 agents 資料夾，之後在編輯頁可直接套用到 DM 底部。
          </p>
        </div>
        <div>
          <Button onClick={handleImportPhoto} disabled={busy || !settings?.assetsLibraryDir}>
            {busy ? <Loader2 className="animate-spin" /> : <ImagePlus />} 匯入照片
          </Button>
        </div>

        {agentPhotos.length > 0 && (
          <>
            <Separator />
            <div className="grid grid-cols-4 gap-3">
              {agentPhotos.map((photo) => (
                <figure key={photo.fileName} className="flex flex-col gap-1">
                  <img
                    src={photo.dataUrl}
                    alt={photo.fileName}
                    className="aspect-[3/4] w-full rounded-md border bg-muted object-contain"
                  />
                  <figcaption className="truncate text-[11px] text-muted-foreground">
                    {photo.fileName}
                  </figcaption>
                </figure>
              ))}
            </div>
          </>
        )}
      </section>

      {status && <p className="text-xs text-muted-foreground">{status}</p>}
    </div>
  )
}
