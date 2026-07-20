import { parseEmphasis } from '@/domain/markdown'
import { colors } from './theme'

/** 標題文字加白色外框（雙層文字疊加） */
function StrokedTitle({ text }: { text: string }) {
  return (
    <span className="relative inline-block leading-none">
      <span
        aria-hidden
        className="absolute inset-0 select-none"
        style={{ WebkitTextStroke: '10px #FFFFFF' }}
      >
        {text}
      </span>
      <span className="relative" style={{ color: colors.red }}>
        {text}
      </span>
    </span>
  )
}

export function DmHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="relative shrink-0 px-9 pb-5 pt-8">
      {/* 左上紅色圓點裝飾 */}
      <div
        className="pointer-events-none absolute left-3 top-3 h-16 w-16 opacity-90"
        style={{
          backgroundImage: `radial-gradient(${colors.red} 2.6px, transparent 2.6px)`,
          backgroundSize: '14px 14px'
        }}
      />
      <h1
        className="text-[76px] font-black tracking-[0.06em]"
        style={{ textShadow: '0 3px 0 rgba(0,0,0,0.08)' }}
      >
        <StrokedTitle text={title} />
      </h1>
      <p className="mt-3 text-[24px] font-black tracking-wide" style={{ color: colors.ink }}>
        {parseEmphasis(subtitle).map((segment, index) =>
          segment.emphasis ? (
            <span key={index} style={{ color: colors.red }}>
              {segment.text}
            </span>
          ) : (
            <span key={index}>{segment.text}</span>
          )
        )}
      </p>
    </div>
  )
}
