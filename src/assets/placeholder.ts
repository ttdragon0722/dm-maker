/** 缺圖時使用的內建假圖（灰色建築剪影 SVG data URL） */
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360">
  <rect width="600" height="360" fill="#E5E7EB"/>
  <g fill="#9CA3AF">
    <rect x="150" y="120" width="90" height="180"/>
    <rect x="255" y="80" width="90" height="220"/>
    <rect x="360" y="140" width="90" height="160"/>
  </g>
  <g fill="#E5E7EB">
    <rect x="165" y="140" width="16" height="16"/><rect x="195" y="140" width="16" height="16"/>
    <rect x="165" y="175" width="16" height="16"/><rect x="195" y="175" width="16" height="16"/>
    <rect x="270" y="100" width="16" height="16"/><rect x="300" y="100" width="16" height="16"/>
    <rect x="270" y="135" width="16" height="16"/><rect x="300" y="135" width="16" height="16"/>
    <rect x="270" y="170" width="16" height="16"/><rect x="300" y="170" width="16" height="16"/>
    <rect x="375" y="160" width="16" height="16"/><rect x="405" y="160" width="16" height="16"/>
    <rect x="375" y="195" width="16" height="16"/><rect x="405" y="195" width="16" height="16"/>
  </g>
  <text x="300" y="330" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#6B7280">尚無圖片</text>
</svg>`

export const PLACEHOLDER_IMAGE = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
