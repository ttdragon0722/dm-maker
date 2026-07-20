import { useCallback, useEffect, useState } from 'react'
import type { AssetCategory, AssetItem, ImportAssetResult } from '@/shared/ipc-types'
import { readImageFiles } from './asset-files'

const describeError = (error: unknown): string =>
  error instanceof Error ? error.message : String(error)

const summarize = (added: number, skipped: string[]): string =>
  skipped.length === 0
    ? `已匯入 ${added} 張照片`
    : `已匯入 ${added} 張，略過 ${skipped.length} 個檔案：${skipped.join('、')}`

/** 素材庫分類的讀取與匯入（選檔複選／拖曳落檔共用）。
 *  匯入成功會重新讀取清單，並回傳新加入的素材供呼叫端插入畫布 */
export function useAssetLibrary(category: AssetCategory) {
  const [assets, setAssets] = useState<AssetItem[]>([])
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const reload = useCallback(async () => {
    try {
      const result = await window.api.listAssets(category)
      if (result.ok) setAssets(result.assets)
      else setStatus(result.error)
    } catch (error) {
      setStatus(`讀取素材庫失敗：${describeError(error)}`)
    }
  }, [category])

  useEffect(() => {
    void reload()
  }, [reload])

  const applyResult = useCallback(
    async (result: ImportAssetResult): Promise<AssetItem[]> => {
      if (result.canceled) return []
      if ('error' in result) {
        setStatus(result.error)
        return []
      }
      await reload()
      setStatus(summarize(result.assets.length, result.skipped))
      return result.assets
    },
    [reload]
  )

  /** 開啟系統選檔視窗（可複選） */
  const importViaDialog = useCallback(async (): Promise<AssetItem[]> => {
    setBusy(true)
    setStatus(null)
    try {
      return await applyResult(await window.api.importAsset(category))
    } catch (error) {
      setStatus(`匯入照片失敗：${describeError(error)}`)
      return []
    } finally {
      setBusy(false)
    }
  }, [applyResult, category])

  /** 匯入拖曳進來的檔案 */
  const importFiles = useCallback(
    async (files: File[]): Promise<AssetItem[]> => {
      setBusy(true)
      setStatus(null)
      try {
        const { payloads, rejected } = await readImageFiles(files)
        if (payloads.length === 0) {
          setStatus(
            rejected.length > 0
              ? `沒有可匯入的圖片：${rejected.join('、')}`
              : '沒有可匯入的圖片'
          )
          return []
        }
        const added = await applyResult(await window.api.importAssetFiles(category, payloads))
        if (added.length > 0 && rejected.length > 0) {
          setStatus(summarize(added.length, rejected))
        }
        return added
      } catch (error) {
        setStatus(`匯入照片失敗：${describeError(error)}`)
        return []
      } finally {
        setBusy(false)
      }
    },
    [applyResult, category]
  )

  return { assets, status, setStatus, busy, reload, importViaDialog, importFiles }
}
