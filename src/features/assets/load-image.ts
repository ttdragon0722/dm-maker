/** 讀取圖片的原始像素尺寸（照片框要靠它維持長寬比不變形） */
export function loadImageSize(
  dataUrl: string
): Promise<{ naturalWidth: number; naturalHeight: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () =>
      resolve({ naturalWidth: image.naturalWidth, naturalHeight: image.naturalHeight })
    image.onerror = () => reject(new Error('圖片載入失敗'))
    image.src = dataUrl
  })
}
