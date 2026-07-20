/** 極簡 markdown 強調解析：`*文字*` 標記強調段落（純函式，供版型渲染） */

export interface EmphasisSegment {
  text: string
  emphasis: boolean
}

const EMPHASIS_PATTERN = /\*([^*]+)\*/g

/** 把字串拆成一般／強調段落；未成對或空的 `*` 視為一般文字 */
export function parseEmphasis(text: string): EmphasisSegment[] {
  const segments: EmphasisSegment[] = []
  let cursor = 0

  for (const match of text.matchAll(EMPHASIS_PATTERN)) {
    const index = match.index ?? 0
    if (index > cursor) segments.push({ text: text.slice(cursor, index), emphasis: false })
    segments.push({ text: match[1], emphasis: true })
    cursor = index + match[0].length
  }

  if (cursor < text.length) segments.push({ text: text.slice(cursor), emphasis: false })
  return segments
}
