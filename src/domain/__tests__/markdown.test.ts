import { describe, expect, it } from 'vitest'
import { parseEmphasis } from '../markdown'

describe('parseEmphasis', () => {
  it('拆出 *強調* 段落', () => {
    expect(parseEmphasis('關注*種籽*，時時更新市場動態。')).toEqual([
      { text: '關注', emphasis: false },
      { text: '種籽', emphasis: true },
      { text: '，時時更新市場動態。', emphasis: false }
    ])
  })

  it('支援多段強調', () => {
    expect(parseEmphasis('*一*二*三*')).toEqual([
      { text: '一', emphasis: true },
      { text: '二', emphasis: false },
      { text: '三', emphasis: true }
    ])
  })

  it('沒有強調時回傳單一一般段落', () => {
    expect(parseEmphasis('純文字')).toEqual([{ text: '純文字', emphasis: false }])
  })

  it('未成對或空的星號視為一般文字', () => {
    expect(parseEmphasis('只有*一顆星')).toEqual([{ text: '只有*一顆星', emphasis: false }])
    expect(parseEmphasis('空的**強調')).toEqual([{ text: '空的**強調', emphasis: false }])
  })

  it('空字串回傳空陣列', () => {
    expect(parseEmphasis('')).toEqual([])
  })
})
