import { useCallback, useRef, useState } from 'react'

/** 從作業系統拖曳圖片進來的接收區。
 *  dragenter/dragleave 會因為進出子元素而反覆觸發，用計數器避免提示閃爍 */
export function useAssetDrop(onFiles: (files: File[]) => unknown) {
  const [dragging, setDragging] = useState(false)
  const depthRef = useRef(0)

  const hasFiles = (event: React.DragEvent): boolean =>
    Array.from(event.dataTransfer.types).includes('Files')

  const onDragEnter = useCallback((event: React.DragEvent) => {
    if (!hasFiles(event)) return
    event.preventDefault()
    depthRef.current += 1
    setDragging(true)
  }, [])

  const onDragOver = useCallback((event: React.DragEvent) => {
    if (!hasFiles(event)) return
    // 不 preventDefault 的話瀏覽器不會觸發 drop
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
  }, [])

  const onDragLeave = useCallback((event: React.DragEvent) => {
    if (!hasFiles(event)) return
    depthRef.current = Math.max(0, depthRef.current - 1)
    if (depthRef.current === 0) setDragging(false)
  }, [])

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      if (!hasFiles(event)) return
      event.preventDefault()
      depthRef.current = 0
      setDragging(false)
      const files = Array.from(event.dataTransfer.files)
      if (files.length > 0) onFiles(files)
    },
    [onFiles]
  )

  return {
    dragging,
    dropProps: { onDragEnter, onDragOver, onDragLeave, onDrop }
  }
}
