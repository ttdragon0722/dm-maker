import { Building2, Crosshair, MessageCircle, TrendingUp, Users } from 'lucide-react'
import type { DmFooter as DmFooterType } from '@/domain/types'
import { colors } from './theme'
import defaultAgentPhoto from '@/assets/CEO.png?inline'

const NAV_ICONS = [Building2, Crosshair, Users, TrendingUp]

export function DmFooter({ footer }: { footer: DmFooterType }) {
  return (
    <div className="mt-5 shrink-0">
      {/* 私訊我橫幅列 */}
      <div className="flex items-stretch gap-4 px-6">
        <div
          className="relative flex flex-1 flex-col justify-center rounded-2xl px-8 py-4 shadow-[0_3px_8px_rgba(0,0,0,0.25)]"
          style={{ background: `linear-gradient(180deg, #E8383E 0%, ${colors.redDark} 100%)` }}
        >
          <div className="flex items-center gap-3">
            <span className="text-[30px] font-black text-white">{footer.bannerLine1}</span>
            <MessageCircle size={30} className="text-white" strokeWidth={2.5} fill="white" />
          </div>
          <div
            className="mt-1 text-[52px] font-black leading-none text-white"
            style={{ textShadow: '0 3px 0 rgba(0,0,0,0.2)' }}
          >
            {footer.bannerLine2}
            <span className="ml-2 align-middle text-[36px]">👆</span>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-white px-7 py-4 shadow-[0_3px_8px_rgba(0,0,0,0.2)]">
          <div className="text-[26px] font-black" style={{ color: colors.ink }}>
            {footer.sideLine1}
          </div>
          <div
            className="text-[26px] font-black underline decoration-4 underline-offset-4"
            style={{ color: colors.red }}
          >
            {footer.sideLine2}
          </div>
        </div>

        <img
          src={footer.agentPhotoDataUrl ?? defaultAgentPhoto}
          alt="業務照片"
          className="h-40 w-auto self-end object-contain object-bottom"
        />
      </div>

      {/* 底部導覽列 */}
      <div
        className="mt-5 flex items-center justify-between px-8 py-3"
        style={{ background: 'rgba(255,255,255,0.35)' }}
      >
        <div className="flex items-center">
          {footer.navItems.map((item, index) => {
            const Icon = NAV_ICONS[index % NAV_ICONS.length]
            return (
              <div key={index} className="flex items-center">
                {index > 0 && (
                  <div className="mx-5 h-6 w-px" style={{ background: `${colors.redDark}66` }} />
                )}
                <div className="flex items-center gap-2">
                  <Icon size={20} style={{ color: colors.redDark }} strokeWidth={2.5} />
                  <span className="text-[17px] font-black" style={{ color: colors.ink }}>
                    {item}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
        <div className="text-[10px] font-medium" style={{ color: colors.redDark }}>
          {footer.legalText}
        </div>
      </div>
    </div>
  )
}
