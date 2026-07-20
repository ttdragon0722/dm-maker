import type { DmDocument } from '@/domain/types'
import { DmPhotoLayer } from '../DmPhotoLayer'
import { PropertyCard } from './PropertyCard'
import { PromoBlock } from './PromoBlock'
import { WEEKLY_DEAL_HEIGHT, WEEKLY_DEAL_WIDTH } from './theme'
import bgImg from '@/assets/weekly-deal/bg.png?inline'

/**
 * DM 主版面：畫布固定為背景圖原始尺寸（1241×2306，所見即所得），
 * 整張「物件派報-去格子.png」直接鋪滿當背景，卡片以 3 欄網格疊在中間格紋區；
 * 左右間距、起始高度與卡片間距由 doc.arrangement 控制（側欄「位置」面板）。
 */
export function WeeklyDealLayout({ doc }: { doc: DmDocument }) {
  const visibleBlocks = doc.blocks.filter((block) => block.kind !== 'promo' || block.enabled)

  return (
    <div
      className="relative overflow-hidden"
      style={{
        width: WEEKLY_DEAL_WIDTH,
        height: WEEKLY_DEAL_HEIGHT,
        fontFamily: `'Noto Sans TC', 'Microsoft JhengHei', sans-serif`
      }}
    >
      <img src={bgImg} alt="" className="absolute inset-0 h-full w-full" />

      <div
        className="absolute inset-x-0"
        style={{
          top: doc.arrangement.y,
          paddingLeft: doc.arrangement.x,
          paddingRight: doc.arrangement.x
        }}
      >
        <div className="grid grid-cols-3" style={{ gap: doc.arrangement.gap }}>
          {visibleBlocks.map((block) =>
            block.kind === 'property-card' ? (
              <PropertyCard key={block.id} property={block.property} config={doc.cardConfig} />
            ) : (
              <PromoBlock key={block.id} block={block} />
            )
          )}
        </div>
      </div>

      {/* 自由圖片（業務照片），疊在卡片之上 */}
      <DmPhotoLayer photos={doc.photos} />
    </div>
  )
}
