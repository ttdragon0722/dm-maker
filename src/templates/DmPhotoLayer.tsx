import type { DmPhoto } from '@/domain/types'

/** 畫布自由圖片渲染層（純渲染，各版型共用）：
 *  依 crop（相對原圖比例）把指定顯示區域鋪滿照片方框 */
export function DmPhotoLayer({ photos }: { photos: DmPhoto[] }) {
  return (
    <>
      {photos.map((photo) => {
        const innerWidth = photo.width / photo.crop.width
        const innerHeight = photo.height / photo.crop.height
        return (
          <div
            key={photo.id}
            className="absolute overflow-hidden"
            style={{ left: photo.x, top: photo.y, width: photo.width, height: photo.height }}
          >
            <img
              src={photo.dataUrl}
              alt=""
              className="absolute max-w-none"
              style={{
                width: innerWidth,
                height: innerHeight,
                left: -photo.crop.x * innerWidth,
                top: -photo.crop.y * innerHeight
              }}
            />
          </div>
        )
      })}
    </>
  )
}
