/**
 * 程序化手繪風 Canvas 貼圖生成器（零外部圖檔、極速載入）
 * 提供：大理石符文六角地磚、2.5 頭身 Q 版英雄表情臉部貼圖、手繪鎧甲紋理與神話天空漸層
 */

import * as THREE from 'three';

const faceCache = new Map();
const tileCache = new Map();
const deckCache = new Map();
let contactShadowTex = null;
let cloudSpriteTex = null;

/**
 * 柔和英雄腳底接觸陰影貼圖（讓 3D 英雄穩實企喺明亮大理石地板上，消除懸空感）
 */
export function getContactShadowTexture() {
  if (contactShadowTex) return contactShadowTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(12, 18, 34, 0.56)');
  grad.addColorStop(0.55, 'rgba(12, 18, 34, 0.28)');
  grad.addColorStop(1, 'rgba(12, 18, 34, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  contactShadowTex = new THREE.CanvasTexture(canvas);
  return contactShadowTex;
}

/**
 * 手繪風柔和積雲精靈貼圖（取代硬邊幾何多面體雲朵）
 */
export function getPainterlyCloudTexture() {
  if (cloudSpriteTex) return cloudSpriteTex;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const puffs = [
    [76, 74, 48],
    [122, 56, 56],
    [172, 72, 46],
    [102, 82, 42],
    [152, 82, 42],
  ];
  for (const [x, y, r] of puffs) {
    const g = ctx.createRadialGradient(x, y - r * 0.25, r * 0.1, x, y, r);
    g.addColorStop(0, 'rgba(255, 253, 248, 0.92)');
    g.addColorStop(0.55, 'rgba(236, 244, 255, 0.55)');
    g.addColorStop(1, 'rgba(220, 234, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  cloudSpriteTex = new THREE.CanvasTexture(canvas);
  cloudSpriteTex.colorSpace = THREE.SRGBColorSpace;
  return cloudSpriteTex;
}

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

  // 立體大理石徑向漸層（中心明亮、邊緣內斂浮雕感）
  const grad = ctx.createRadialGradient(128, 112, 18, 128, 128, 138);
  grad.addColorStop(0, hexToCss(baseHex));
  grad.addColorStop(0.76, hexToCss(baseHex));
  grad.addColorStop(1, '#0c1322');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // 高光石材光澤層
  const gloss = ctx.createLinearGradient(0, 0, 256, 256);
  gloss.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  gloss.addColorStop(0.5, 'rgba(255, 255, 255, 0.02)');
  gloss.addColorStop(1, 'rgba(0, 0, 0, 0.18)');
  ctx.fillStyle = gloss;
  ctx.fillRect(0, 0, 256, 256);

  // 細緻大理石紋理脈絡
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 7; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, 22 + i * 36);
    ctx.bezierCurveTo(75, 10 + i * 38, 172, 52 + i * 30, 256, 20 + i * 36);
    ctx.stroke();
  }

  // 內嵌神話六角幾何金紋
  const trimCss = hexToCss(trimHex);
  ctx.strokeStyle = `${trimCss}88`;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    const x = 128 + Math.cos(a) * 98;
    const y = 128 + Math.sin(a) * 98;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  // 內圈法陣細環與四角星紋
  ctx.strokeStyle = `${trimCss}44`;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(128, 128, 66, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = `${trimCss}38`;
  ctx.beginPath();
  ctx.arc(128, 128, 7, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tileCache.set(key, tex);
  return tex;
}

/**
 * 生成陽光大理石神殿浮空舞台主甲板貼圖（1024px 暖白大理石拼花＋鎏金星盤法陣＋溫潤邊緣）
 */
export function getSanctuaryDeckTexture(baseHex, trimHex) {
  const key = `${baseHex}_${trimHex}`;
  if (deckCache.has(key)) return deckCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // 明亮陽光大理石基底漸層（取代暗黑海軍藍地板）
  const grad = ctx.createRadialGradient(512, 490, 60, 512, 512, 520);
  grad.addColorStop(0, hexToCss(baseHex));
  grad.addColorStop(0.72, hexToCss(baseHex));
  grad.addColorStop(1, '#3b4963');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // 柔和日光高光暈染
  const sunWash = ctx.createRadialGradient(512, 440, 20, 512, 480, 420);
  sunWash.addColorStop(0, 'rgba(255, 250, 235, 0.36)');
  sunWash.addColorStop(0.6, 'rgba(255, 245, 220, 0.1)');
  sunWash.addColorStop(1, 'rgba(15, 23, 42, 0.22)');
  ctx.fillStyle = sunWash;
  ctx.fillRect(0, 0, 1024, 1024);

  // 手繪大理石石材紋理脈絡
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 14; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, 40 + i * 72);
    ctx.bezierCurveTo(280, 10 + i * 75, 680, 95 + i * 68, 1024, 35 + i * 72);
    ctx.stroke();
  }

  // 雕花放射石板拼接線
  ctx.strokeStyle = 'rgba(40, 52, 74, 0.18)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 16; i += 1) {
    const a = (Math.PI * 2 * i) / 16;
    ctx.beginPath();
    ctx.moveTo(512 + Math.cos(a) * 110, 512 + Math.sin(a) * 110);
    ctx.lineTo(512 + Math.cos(a) * 488, 512 + Math.sin(a) * 488);
    ctx.stroke();
  }

  // 同心神殿鎏金星盤法陣環
  const trimCss = hexToCss(trimHex);
  for (const [r, w, alpha] of [[472, 12, 'dd'], [440, 5, '88'], [340, 4, '55'], [170, 5, '77'], [110, 3, '55']]) {
    ctx.strokeStyle = `${trimCss}${alpha}`;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(512, 512, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 外環神話幾何菱形鑲邊
  ctx.fillStyle = `${trimCss}aa`;
  for (let i = 0; i < 32; i += 1) {
    const a = (Math.PI * 2 * i) / 32;
    const x = 512 + Math.cos(a) * 456;
    const y = 512 + Math.sin(a) * 456;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + Math.PI / 4);
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  }

  // 楚河漢界黃金中線裝飾
  ctx.strokeStyle = `${trimCss}88`;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(96, 512);
  ctx.lineTo(928, 512);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  deckCache.set(key, tex);
  return tex;
}

/**
 * 生成給 PMREMGenerator 使用的柔光棚拍天空反射環境貼圖，讓真 3D 英雄金屬鎧甲呈現立體光澤
 */
export function createStudioEnvTexture(topHex, midHex, bottomHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, hexToCss(topHex));
  grad.addColorStop(0.45, hexToCss(midHex));
  grad.addColorStop(0.75, hexToCss(bottomHex));
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // 兩盞柔光棚燈高光斑（令金甲與武器有明顯高光邊）
  const spots = [
    [68, 34, 42, 'rgba(255, 250, 232, 0.92)'],
    [192, 42, 36, 'rgba(180, 230, 255, 0.78)'],
  ];
  for (const [sx, sy, sr, col] of spots) {
    const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
    sg.addColorStop(0, col);
    sg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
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
