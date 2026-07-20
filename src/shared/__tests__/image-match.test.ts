import { describe, expect, it } from 'vitest'
import { matchImageFiles, mimeTypeForFileName } from '../image-match'

describe('matchImageFiles', () => {
  it('去副檔名後不分大小寫比對', () => {
    const result = matchImageFiles(
      ['01_1044784', '02_1905822'],
      ['01_1044784.JPG', '02_1905822.png', 'readme.txt']
    )
    expect(result).toEqual({ '01_1044784': '01_1044784.JPG', '02_1905822': '02_1905822.png' })
  })

  it('沒對到的 key 不出現在結果', () => {
    const result = matchImageFiles(['03_x'], ['01.jpg'])
    expect(result).toEqual({})
  })

  it('忽略非圖片副檔名', () => {
    const result = matchImageFiles(['01'], ['01.gif', '01.pdf'])
    expect(result).toEqual({})
  })

  it('同 key 多候選時依副檔名優先序取第一個', () => {
    const result = matchImageFiles(['01'], ['01.webp', '01.jpg'])
    expect(result).toEqual({ '01': '01.jpg' })
  })

  it('fileKey 前後空白不影響比對', () => {
    const result = matchImageFiles([' 01_a '], ['01_a.png'])
    expect(result).toEqual({ ' 01_a ': '01_a.png' })
  })
})

describe('mimeTypeForFileName', () => {
  it('回傳對應 MIME，未知副檔名回傳 null', () => {
    expect(mimeTypeForFileName('a.jpg')).toBe('image/jpeg')
    expect(mimeTypeForFileName('a.PNG')).toBe('image/png')
    expect(mimeTypeForFileName('a.webp')).toBe('image/webp')
    expect(mimeTypeForFileName('a.gif')).toBeNull()
  })
})
