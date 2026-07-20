import type { ComponentType } from 'react'
import type { DmDocument } from '@/domain/types'

/** DM 版型介面：新增版型時實作此介面並在 registry 註冊 */
export interface DmTemplate {
  id: string
  name: string
  /** 版型畫布寬度（px），預覽縮放以此為準 */
  width: number
  /** 版型畫布高度（px），預覽「檢視整張」需要 */
  height: number
  Layout: ComponentType<{ doc: DmDocument }>
}
