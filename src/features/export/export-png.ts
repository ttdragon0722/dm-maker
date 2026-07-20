import { toPng } from 'html-to-image'

export const EXPORT_PIXEL_RATIO = 2

/** 把 DM 畫布 DOM 轉成 PNG data URL（2x 解析度） */
export async function renderPngDataUrl(node: HTMLElement): Promise<string> {
  return toPng(node, {
    pixelRatio: EXPORT_PIXEL_RATIO,
    cacheBust: false,
    style: { margin: '0' }
  })
}

export function dataUrlToBase64(dataUrl: string): string {
  const commaIndex = dataUrl.indexOf(',')
  if (commaIndex < 0) throw new Error('無效的 data URL')
  return dataUrl.slice(commaIndex + 1)
}
