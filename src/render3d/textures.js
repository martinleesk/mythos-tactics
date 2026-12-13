/**
 * 程序化手繪風 Canvas 貼圖生成器（零外部圖檔、極速載入）
 * 提供：大理石符文六角地磚、2.5 頭身 Q 版英雄表情臉部貼圖、手繪鎧甲紋理與神話天空漸層
 */

import * as THREE from 'three';

const faceCache = new Map();
const tileCache = new Map();

function hexToCss(hex) {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

/**
 * 生成帶有大理石紋理與金色符文邊框的六角地磚貼圖
 */
export function getMarbleTileTexture(baseHex, trimHex) {
  const key = `${baseHex}_${trimHex}`;
  if (tileCache.has(key)) return tileCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // 柔和徑向石材漸層
  const grad = ctx.createRadialGradient(128, 118, 16, 128, 128, 140);
  grad.addColorStop(0, hexToCss(baseHex));
  grad.addColorStop(1, '#0d1424');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // 手繪大理石紋理脈絡
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, 30 + i * 38);
    ctx.bezierCurveTo(80, 15 + i * 42, 165, 55 + i * 32, 256, 25 + i * 38);
    ctx.stroke();
  }

  // 內圈神話幾何金紋
  ctx.strokeStyle = `${hexToCss(trimHex)}66`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `${hexToCss(trimHex)}33`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(128, 128, 72, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tileCache.set(key, tex);
  return tex;
}

/**
 * 為 2.5 頭身 Q 版英雄生成清晰、生動的手繪卡通臉部貼圖（雙眼高光、眉宇、神紋／嘴型）
 */
export function getChibiFaceTexture(heroId, style) {
  if (faceCache.has(heroId)) return faceCache.get(heroId);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // 膚色底色與柔光腮紅
  const skinCss = hexToCss(style.skin);
  ctx.fillStyle = skinCss;
  ctx.fillRect(0, 0, 256, 256);

  // 頂部髮際陰影
  const hairGrad = ctx.createLinearGradient(0, 0, 0, 95);
  hairGrad.addColorStop(0, hexToCss(style.hair ?? style.cloth));
  hairGrad.addColorStop(0.75, hexToCss(style.hair ?? style.cloth));
  hairGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hairGrad;
  ctx.fillRect(0, 0, 256, 95);

  // 臉部集中繪製在 UV 正面區域（SphereGeometry 正面對應 x ≈ 128, y ≈ 128）
  const cx = 128;
  const cy = 132;

  // 腮紅（柔和卡通質感）
  for (const dir of [-1, 1]) {
    const blush = ctx.createRadialGradient(cx + dir * 28, cy + 16, 2, cx + dir * 28, cy + 16, 16);
    blush.addColorStop(0, 'rgba(255, 110, 120, 0.32)');
    blush.addColorStop(1, 'rgba(255, 110, 120, 0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.arc(cx + dir * 28, cy + 16, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  // 大眼 Q 版雙眼（黑瞳＋神系虹膜＋雙白高光）
  const eyeColor = hexToCss(style.glow);
  for (const dir of [-1, 1]) {
    const ex = cx + dir * 21;
    const ey = cy;

    // 眼白
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 11, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // 虹膜
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.ellipse(ex, ey + 1, 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // 瞳孔
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(ex, ey + 2, 4.8, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // 卡通大高光
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 3, ey - 4, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + 3, ey + 4, 1.6, 0, Math.PI * 2);
    ctx.fill();

    // 粗上眼線與英氣眉毛
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(ex, ey - 1, 11, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();

    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ex - dir * 9, ey - 16);
    ctx.lineTo(ex + dir * 9, ey - 19);
    ctx.stroke();
  }

  // 額頭神話印記（東方／高天原／埃及角色）
  if (['nezha', 'sun_wukong', 'amaterasu', 'nine_tailed_fox', 'ra'].includes(heroId)) {
    ctx.fillStyle = hexToCss(style.metal);
    ctx.beginPath();
    ctx.moveTo(cx, cy - 26);
    ctx.lineTo(cx + 6, cy - 18);
    ctx.lineTo(cx, cy - 10);
    ctx.lineTo(cx - 6, cy - 18);
    ctx.closePath();
    ctx.fill();
  }

  // 自信微笑／堅毅嘴型
  ctx.strokeStyle = '#4a2511';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy + 16, 8, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  faceCache.set(heroId, tex);
  return tex;
}

/**
 * 生成神話天空穹頂漸層貼圖
 */
export function createSkyGradientTexture(topHex, midHex, bottomHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, hexToCss(topHex));
  grad.addColorStop(0.55, hexToCss(midHex));
  grad.addColorStop(1, hexToCss(bottomHex));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
