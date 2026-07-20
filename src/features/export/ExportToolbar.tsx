import { useState, type RefObject } from 'react'
import { FileImage, FileText, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { dataUrlToBase64, renderPngDataUrl } from './export-png'
import { pngToPdfBase64 } from './export-pdf'

const timestamp = (): string => {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`
}

export function ExportToolbar({ canvasRef }: { canvasRef: RefObject<HTMLDivElement | null> }) {
  const [busy, setBusy] = useState<'png' | 'pdf' | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const exportAs = async (format: 'png' | 'pdf') => {
    const node = canvasRef.current
    if (!node) return
    setBusy(format)
    setMessage(null)
    try {
      const pngDataUrl = await renderPngDataUrl(node)
      const dataBase64 =
        format === 'png' ? dataUrlToBase64(pngDataUrl) : await pngToPdfBase64(pngDataUrl)
      const result = await window.api.saveFile({
        defaultFileName: `dm-${timestamp()}.${format}`,
        filterName: format === 'png' ? 'PNG 圖片' : 'PDF 文件',
        extensions: [format],
        dataBase64
      })
      if (result.canceled) return
      if ('error' in result) setMessage(result.error)
      else setMessage(`已儲存：${result.filePath}`)
    } catch (error) {
      setMessage(`輸出失敗：${error instanceof Error ? error.message : String(error)}`)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="flex items-center gap-2">
      {message && (
        <span className="max-w-72 truncate text-xs text-muted-foreground" title={message}>
          {message}
        </span>
      )}
      <Button size="sm" onClick={() => exportAs('png')} disabled={busy !== null}>
        {busy === 'png' ? <Loader2 className="animate-spin" /> : <FileImage />} 輸出 PNG
      </Button>
      <Button size="sm" variant="outline" onClick={() => exportAs('pdf')} disabled={busy !== null}>
        {busy === 'pdf' ? <Loader2 className="animate-spin" /> : <FileText />} 輸出 PDF
      </Button>
    </div>
  )
}
