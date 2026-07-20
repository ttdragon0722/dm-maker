import type { CSSProperties, MouseEvent } from 'react'
import { MapPin } from 'lucide-react'
import type { CardBlockKey, DmCardConfig, Property } from '@/domain/types'
import { PLACEHOLDER_IMAGE } from '@/assets/placeholder'
import { colors } from './theme'

const formatWan = (value: number): string =>
  Number.isInteger(value) ? String(value) : value.toFixed(0)

const formatPing = (value: number): string => value.toFixed(1)

/** 房/廳/衛文字（如 3房2廳2衛）；資料皆缺時回 null */
const formatRooms = (property: Property): string | null => {
  const parts = [
    property.rooms != null ? `${property.rooms}房` : null,
    property.livingRooms != null ? `${property.livingRooms}廳` : null,
    property.bathrooms != null ? `${property.bathrooms}衛` : null
  ].filter((part): part is string => part !== null)
  return parts.length > 0 ? parts.join('') : null
}

interface PropertyCardProps {
  property: Property
  config: DmCardConfig
  /** 編輯模式（編輯卡片視窗用）：點選區塊（文字或照片）回呼；未提供時卡片為純渲染 */
  onSelectText?: (key: CardBlockKey) => void
  /** 編輯模式目前選取的區塊，會以外框高亮 */
  selectedTextKey?: CardBlockKey | null
}

/** 單一物件卡片（依 card.png 版式）；名稱、照片、現價為必要元素，其餘依 config 顯示。
 *  各文字區塊字級來自 config.fontSizes（附屬文字依預設比例跟著縮放），再乘整體 fontScale */
export function PropertyCard({ property, config, onSelectText, selectedTextKey }: PropertyCardProps) {
  const rooms = formatRooms(property)
  const sizes = config.fontSizes
  const fs = (px: number): CSSProperties => ({ fontSize: px * config.fontScale })

  /** 編輯模式下讓區塊可點選並高亮 */
  const editable = (key: CardBlockKey): {
    onClick?: (event: MouseEvent) => void
    style?: CSSProperties
  } => {
    if (!onSelectText) return {}
    return {
      onClick: (event) => {
        event.stopPropagation()
        onSelectText(key)
      },
      style: {
        cursor: 'pointer',
        outline: selectedTextKey === key ? `2px solid ${colors.red}` : '1px dashed #BBB',
        outlineOffset: 2
      }
    }
  }

  /** 合併字級、既有樣式與編輯模式樣式 */
  const blockStyle = (key: CardBlockKey, px: number, extra?: CSSProperties): CSSProperties => ({
    ...fs(px),
    ...extra,
    ...editable(key).style
  })

  return (
    <div
      className="relative flex flex-col overflow-hidden rounded-xl bg-white p-2.5 shadow-[0_2px_6px_rgba(0,0,0,0.18)]"
      style={{ color: colors.ink }}
    >
      {/* 左上編號角標 */}
      {config.showDisplayNo && (
        <div
          className="absolute left-0 top-0 z-10 flex h-11 w-14 items-start justify-center pt-1 font-black text-white"
          onClick={editable('displayNo').onClick}
          style={blockStyle('displayNo', sizes.displayNo, {
            background: colors.red,
            clipPath: 'polygon(0 0, 100% 0, 100% 62%, 50% 100%, 0 62%)'
          })}
        >
          {property.displayNo}
        </div>
      )}

      {/* 照片（顯示高度由 config.imageHeight 控制） */}
      <img
        src={property.imageDataUrl ?? PLACEHOLDER_IMAGE}
        alt={property.name}
        className="w-full rounded-lg object-cover"
        onClick={editable('image').onClick}
        style={{ height: config.imageHeight, ...editable('image').style }}
      />

      {/* 物件編號 */}
      {config.showCode && (
        <div
          className="mt-2.5 flex items-center gap-2"
          onClick={editable('code').onClick}
          style={editable('code').style}
        >
          <span
            className="rounded px-2 py-0.5 font-bold text-white"
            style={{ ...fs(sizes.code * (13 / 15)), background: colors.charcoal }}
          >
            物件編號
          </span>
          <span className="font-bold tracking-wide" style={fs(sizes.code)}>
            {property.code}
          </span>
        </div>
      )}

      {/* 名稱與地址 */}
      <div
        className="mt-1.5 font-black leading-snug"
        onClick={editable('name').onClick}
        style={blockStyle('name', sizes.name)}
      >
        {property.name}
      </div>
      {config.showAddress && (
        <div
          className="mt-1 flex items-center gap-1 font-medium"
          onClick={editable('address').onClick}
          style={blockStyle('address', sizes.address, { color: '#555' })}
        >
          <MapPin
            size={Math.round(sizes.address * (14 / 13) * config.fontScale)}
            style={{ color: colors.red }}
            strokeWidth={2.5}
          />
          {property.address}
        </div>
      )}

      {/* 虛線分隔線 */}
      {config.showDivider && (
        <div className="mt-2 border-t border-dashed" style={{ borderColor: '#DDD' }} />
      )}

      {/* 坪數與型態 */}
      {(config.showSizePing || config.showPropertyType) && (
        <div className="mt-2 flex items-start justify-between">
          {config.showSizePing ? (
            <div onClick={editable('sizePing').onClick} style={editable('sizePing').style}>
              <div className="font-bold" style={{ ...fs(sizes.sizePing * (12 / 20)), color: '#666' }}>
                建物登記坪數
              </div>
              <div className="font-black leading-tight" style={fs(sizes.sizePing)}>
                {formatPing(property.sizePing)}
                <span className="font-bold" style={fs(sizes.sizePing * (13 / 20))}>
                  坪
                </span>
              </div>
            </div>
          ) : (
            <div />
          )}
          {config.showPropertyType && (
            <div
              className="flex flex-col items-end"
              onClick={editable('propertyType').onClick}
              style={editable('propertyType').style}
            >
              <span
                className="rounded px-1.5 py-0.5 font-bold"
                style={{
                  ...fs(sizes.propertyType * (12 / 15)),
                  background: colors.yellowLight,
                  color: colors.redDark
                }}
              >
                型態
              </span>
              <div className="mt-0.5 font-bold" style={fs(sizes.propertyType)}>
                {property.propertyType}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 房/廳/衛 */}
      {config.showRooms && rooms && (
        <div
          className="mt-1 font-bold"
          onClick={editable('rooms').onClick}
          style={blockStyle('rooms', sizes.rooms, { color: '#555' })}
        >
          {rooms}
        </div>
      )}

      {/* 價格列 */}
      <div className="mt-1.5 flex items-end justify-between">
        {config.showPriceOld ? (
          <div
            className="font-bold line-through decoration-2"
            onClick={editable('priceOld').onClick}
            style={blockStyle('priceOld', sizes.priceOld, { color: '#9A9A9A' })}
          >
            {formatWan(property.priceOld)}
            <span style={fs(sizes.priceOld * (12 / 19))}>萬</span>
          </div>
        ) : (
          <div />
        )}
        <div className="flex items-end gap-1">
          <span
            className="mb-1.5 inline-block"
            style={{
              width: 0,
              height: 0,
              borderTop: '7px solid transparent',
              borderBottom: '7px solid transparent',
              borderLeft: `11px solid ${colors.red}`
            }}
          />
          <span
            className="font-black leading-none"
            onClick={editable('priceNew').onClick}
            style={blockStyle('priceNew', sizes.priceNew, { color: colors.red })}
          >
            {formatWan(property.priceNew)}
            <span className="font-black" style={fs(sizes.priceNew * (15 / 30))}>
              萬
            </span>
          </span>
        </div>
      </div>
    </div>
  )
}
