import type { DmTemplate } from '../types'
import { WeeklyDealLayout } from './WeeklyDealLayout'
import { WEEKLY_DEAL_HEIGHT, WEEKLY_DEAL_WIDTH } from './theme'

export const weeklyDealTemplate: DmTemplate = {
  id: 'weekly-deal',
  name: '每週降價專區',
  width: WEEKLY_DEAL_WIDTH,
  height: WEEKLY_DEAL_HEIGHT,
  Layout: WeeklyDealLayout
}
