import type { PromoBlock as PromoBlockType } from '@/domain/types'
import promoImg from '@/assets/weekly-deal/promo-search.png?inline'

/** 內建預設宣傳圖（桃紅.png）；使用者可從素材庫換成自己的成圖 */
export const DEFAULT_PROMO_IMAGE = promoImg

/** 2 倍寬宣傳區塊（指定代尋開發）：使用美編成圖，可整塊關閉、可移動位置、可換圖 */
export function PromoBlock({ block }: { block: PromoBlockType }) {
  return (
    <div className="col-span-2 flex items-center">
      <img
        src={block.imageDataUrl ?? DEFAULT_PROMO_IMAGE}
        alt={block.title}
        className="block w-full"
      />
    </div>
  )
}
