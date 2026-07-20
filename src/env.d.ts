/// <reference types="vite/client" />

import type { DmMakerApi } from '@/shared/ipc-types'

/** ?inline 強制 Vite 以 base64 data URL 打包（輸出截圖時不依賴 file:// 資源） */
declare module '*.png?inline' {
  const src: string
  export default src
}

declare global {
  interface Window {
    api: DmMakerApi
  }
}

export {}
