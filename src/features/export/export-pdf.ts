import { PDFDocument } from 'pdf-lib'

/** 把 PNG data URL 內嵌成等尺寸單頁 PDF，回傳 base64 */
export async function pngToPdfBase64(pngDataUrl: string): Promise<string> {
  const pdf = await PDFDocument.create()
  const image = await pdf.embedPng(pngDataUrl)
  // 以 CSS px 當作 pt 使用，維持長寬比例即可
  const page = pdf.addPage([image.width, image.height])
  page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height })
  return pdf.saveAsBase64()
}
