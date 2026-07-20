import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useAssetDrop } from './use-asset-drop'

/** 可從作業系統拖曳圖片進來的區域：拖曳時顯示虛線提示，放開即觸發匯入 */
export function AssetDropZone({
  onFiles,
  hint,
  className,
  children
}: {
  onFiles: (files: File[]) => unknown
  hint: string
  className?: string
  children: ReactNode
}) {
  const { dragging, dropProps } = useAssetDrop(onFiles)

  return (
    <div {...dropProps} className={cn('relative', className)}>
      {children}
      {dragging && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-lg border-2 border-dashed border-primary bg-primary/10 p-2 text-center text-xs font-medium text-primary">
          {hint}
        </div>
      )}
    </div>
  )
}
