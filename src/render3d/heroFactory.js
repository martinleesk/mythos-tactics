/**
 * 80 位公領域世界神話英雄 — 2.5 頭身 Q 版卡通描邊（Chibi-Heroic + Inverted-Hull Toon Outline）
 * 結合 Canvas 手繪表情臉部貼圖、LatheGeometry 精雕胸甲、曲面包披風、80 位專屬頭冠/神兵/背飾與星級光晶
 */

import * as THREE from 'three';
import { getChibiFaceTexture, getContactShadowTexture } from './textures.js';

const HERO_STYLE = Object.freeze({
  // === 東方天庭 ===
  sun_wukong:      { armor: 0xd97706, cloth: 0xb91c1c, metal: 0xfacc15, glow: 0xfef08a, skin: 0xf2c094, cape: 0xdc2626 },
  nezha:           { armor: 0xdc2626, cloth: 0xfef2f2, metal: 0xfbbf24, glow: 0xff6b35, skin: 0xf7d8be, cape: 0xef4444 },
  nine_tailed_fox: { armor: 0xf8fafc, cloth: 0xbe123c, metal: 0xfde047, glow: 0xf472b6, skin: 0xfde8dc, cape: 0xfda4af },

  // === 奧林匹斯 ===
  zeus:            { armor: 0xf8fafc, cloth: 0x1d4ed8, metal: 0xfacc15, glow: 0x7dd3fc, skin: 0xf0cbb0, cape: 0x2563eb },
  athena:          { armor: 0xe2e8f0, cloth: 0x1e3a8a, metal: 0xf59e0b, glow: 0xfef08a, skin: 0xf3d1b8, cape: 0x991b1b },
  poseidon:        { armor: 0x0f766e, cloth: 0x164e63, metal: 0xfbbf24, glow: 0x38bdf8, skin: 0xe2c2a8, cape: 0x0284c7 },

  // === 阿斯嘉特 ===
  thor:            { armor: 0x334155, cloth: 0x991b1b, metal: 0xcbd5e1, glow: 0x38bdf8, skin: 0xefc9ad, cape: 0xb91c1c },
  loki:            { armor: 0x064e3b, cloth: 0x111827, metal: 0xfacc15, glow: 0x34d399, skin: 0xedd5c5, cape: 0x047857 },
  valkyrie:        { armor: 0xe2e8f0, cloth: 0x1e40af, metal: 0xfbbf24, glow: 0x93c5fd, skin: 0xf5d6c0, cape: 0x1d4ed8 },

  // === 太陽神殿 ===
  anubis:          { armor: 0x18181b, cloth: 0x1e3a8a, metal: 0xf59e0b, glow: 0x22d3ee, skin: 0x18181b, cape: 0x1e293b },
  horus:           { armor: 0x1d4ed8, cloth: 0xfef3c7, metal: 0xf59e0b, glow: 0xffb703, skin: 0xd99b66, cape: 0xd97706 },
  ra:              { armor: 0xfef3c7, cloth: 0xb45309, metal: 0xfacc15, glow: 0xff9f1c, skin: 0xd99b66, cape: 0xf59e0b },

  // === 高天原 ===
  amaterasu:       { armor: 0xf8fafc, cloth: 0xbe123c, metal: 0xfacc15, glow: 0xfde047, skin: 0xfbe5d8, cape: 0xe11d48 },
  susanoo:         { armor: 0x1e1b4b, cloth: 0x9f1239, metal: 0xe2e8f0, glow: 0x60a5fa, skin: 0xf0d2be, cape: 0x312e81 },
  tsukuyomi:       { armor: 0x312e81, cloth: 0x1e1b4b, metal: 0xe2e8f0, glow: 0xc084fc, skin: 0xf6e4dc, cape: 0x4c1d95 },
  orochi:          { armor: 0x1f1235, cloth: 0x581c87, metal: 0x94a3b8, glow: 0xc026d3, skin: 0x3b2854, cape: 0x4c1d95 },

  // === 5 費傳說主神 ===
  pangu:           { armor: 0x065f46, cloth: 0x10b981, metal: 0xfacc15, glow: 0x34d399, skin: 0xf0c9a8, cape: 0x047857 },
  apollo:          { armor: 0xfef3c7, cloth: 0xb91c1c, metal: 0xfbbf24, glow: 0xfde047, skin: 0xf5cfa9, cape: 0xdc2626 },
  odin:            { armor: 0x1e3a8a, cloth: 0x0f172a, metal: 0xf5c542, glow: 0x60a5fa, skin: 0xe6cbb8, cape: 0x1d4ed8 },
  osiris:          { armor: 0x115e59, cloth: 0x0f172a, metal: 0xf5c542, glow: 0x2dd4bf, skin: 0xd99b66, cape: 0x0d9488 },
  izanagi:         { armor: 0x1e3a8a, cloth: 0x991b1b, metal: 0xfacc15, glow: 0x2dd4bf, skin: 0xf6e6dc, cape: 0x312e81 },
  // === 古巴比倫天門 ===
  enkidu:          { armor: 0x1d4ed8, cloth: 0x065f46, metal: 0xfacc15, glow: 0x34d399, skin: 0xf0d2be, cape: 0x047857 },
  ishtar:          { armor: 0x1e3a8a, cloth: 0x7e22ce, metal: 0xfbbf24, glow: 0xfde047, skin: 0xf7dfd0, cape: 0x1d4ed8 },
  marduk:          { armor: 0x1e40af, cloth: 0x0f172a, metal: 0xfacc15, glow: 0x38bdf8, skin: 0xe6c4a8, cape: 0xb45309 },
  gilgamesh:       { armor: 0xd97706, cloth: 0x1e3a8a, metal: 0xfacc15, glow: 0xfef08a, skin: 0xf4d2b4, cape: 0xb91c1c },
  // === Milestone 2 (+23 英雄配色) ===
  nuwa:            { armor: 0x10b981, cloth: 0xf8fafc, metal: 0xfacc15, glow: 0x34d399, skin: 0xfbe6d8, cape: 0x059669 },
  fuxi:            { armor: 0x1d4ed8, cloth: 0xe0f2fe, metal: 0xfacc15, glow: 0x60a5fa, skin: 0xf0d2be, cape: 0x1e3a8a },
  houyi:           { armor: 0xb45309, cloth: 0x991b1b, metal: 0xf59e0b, glow: 0xff6b35, skin: 0xebc5a6, cape: 0xdc2626 },
  yangjian:        { armor: 0xcbd5e1, cloth: 0x1e3a8a, metal: 0xfacc15, glow: 0x38bdf8, skin: 0xf3d4be, cape: 0x1d4ed8 },
  hera:            { armor: 0x6d28d9, cloth: 0xf8fafc, metal: 0xfacc15, glow: 0xc084fc, skin: 0xf7ded0, cape: 0x5b21b6 },
  hades:           { armor: 0x18181b, cloth: 0x312e81, metal: 0x94a3b8, glow: 0xa855f7, skin: 0xe2d5d0, cape: 0x1e1b4b },
  artemis:         { armor: 0xf1f5f9, cloth: 0x0f766e, metal: 0xe2e8f0, glow: 0x5eead4, skin: 0xf8e3d6, cape: 0x115e59 },
  ares:            { armor: 0x7f1d1d, cloth: 0x1f2937, metal: 0xd97706, glow: 0xff4500, skin: 0xe6be9e, cape: 0x991b1b },
  freya:           { armor: 0x059669, cloth: 0xfef3c7, metal: 0xfacc15, glow: 0x6ee7b7, skin: 0xf9e4d8, cape: 0x047857 },
  heimdall:        { armor: 0xf8fafc, cloth: 0x1d4ed8, metal: 0xfacc15, glow: 0x38bdf8, skin: 0xf0ceb5, cape: 0xf59e0b },
  tyr:             { armor: 0x334155, cloth: 0x1e3a8a, metal: 0xfbbf24, glow: 0x93c5fd, skin: 0xedc9ad, cape: 0x1e40af },
  fenrir:          { armor: 0x1e293b, cloth: 0x0f172a, metal: 0x94a3b8, glow: 0x38bdf8, skin: 0xcbd5e1, cape: 0x334155 },
  isis:            { armor: 0xfef3c7, cloth: 0x0d9488, metal: 0xfacc15, glow: 0x2dd4bf, skin: 0xe8bc98, cape: 0x0f766e },
  set:             { armor: 0x7f1d1d, cloth: 0x18181b, metal: 0xf59e0b, glow: 0xf97316, skin: 0xd49b72, cape: 0x991b1b },
  bastet:          { armor: 0x0f766e, cloth: 0x1e293b, metal: 0xfacc15, glow: 0xfde047, skin: 0xe6bc98, cape: 0x115e59 },
  thoth:           { armor: 0xf8fafc, cloth: 0x312e81, metal: 0xfacc15, glow: 0x818cf8, skin: 0xdeb490, cape: 0x1e1b4b },
  izanami:         { armor: 0x4c1d95, cloth: 0x881337, metal: 0xfacc15, glow: 0xc084fc, skin: 0xf6e2da, cape: 0x3b0764 },
  kaguya:          { armor: 0xfce7f3, cloth: 0xfef08a, metal: 0xfacc15, glow: 0xfde047, skin: 0xfdeae2, cape: 0xf472b6 },
  shuten:          { armor: 0x991b1b, cloth: 0x18181b, metal: 0xf59e0b, glow: 0xef4444, skin: 0xf0c2a2, cape: 0x7f1d1d },
  tiamat:          { armor: 0x0e7490, cloth: 0x1e3a8a, metal: 0xfacc15, glow: 0x22d3ee, skin: 0xe4d6e8, cape: 0x155e75 },
  shamash:         { armor: 0xfef3c7, cloth: 0x1d4ed8, metal: 0xfacc15, glow: 0xfde047, skin: 0xf0c9a6, cape: 0xd97706 },
  nabu:            { armor: 0x1e40af, cloth: 0x78350f, metal: 0xfbbf24, glow: 0x60a5fa, skin: 0xefc9aa, cape: 0x1e3a8a },
  ereshkigal:      { armor: 0x881337, cloth: 0x18181b, metal: 0xfacc15, glow: 0xfb7185, skin: 0xf8e0d4, cape: 0x4c0519 },
  // === 凱爾特聖林 (8) ===
  dagda:           { armor: 0x065f46, cloth: 0x78350f, metal: 0xfacc15, glow: 0x34d399, skin: 0xf0c8a8, cape: 0x047857 },
  nuada:           { armor: 0xe2e8f0, cloth: 0x059669, metal: 0xf8fafc, glow: 0x6ee7b7, skin: 0xf4d6c4, cape: 0x047857 },
  cu_chulainn:     { armor: 0x047857, cloth: 0x991b1b, metal: 0xd97706, glow: 0xef4444, skin: 0xf2ccb2, cape: 0x065f46 },
  scathach:        { armor: 0x1e1b4b, cloth: 0x064e3b, metal: 0xcbd5e1, glow: 0xf43f5e, skin: 0xf6dfd4, cape: 0x312e81 },
  morrigan:        { armor: 0x18181b, cloth: 0x064e3b, metal: 0xfacc15, glow: 0xa855f7, skin: 0xf4dce0, cape: 0x1e1b4b },
  danu:            { armor: 0xf8fafc, cloth: 0x10b981, metal: 0xfacc15, glow: 0x6ee7b7, skin: 0xfbe8dc, cape: 0x059669 },
  brigid:          { armor: 0xfef3c7, cloth: 0xb45309, metal: 0xf59e0b, glow: 0xff6b35, skin: 0xf8dfd0, cape: 0xd97706 },
  lugh:            { armor: 0xf59e0b, cloth: 0x065f46, metal: 0xfde047, glow: 0xfef08a, skin: 0xf4cfa8, cape: 0x047857 },
  // === 瑪雅星曆 (8) ===
  chaac:           { armor: 0x0e7490, cloth: 0x1e3a8a, metal: 0xfacc15, glow: 0x22d3ee, skin: 0xd9a074, cape: 0x155e75 },
  ah_puch:         { armor: 0x18181b, cloth: 0x0f766e, metal: 0xe2e8f0, glow: 0x2dd4bf, skin: 0xd6d3d1, cape: 0x1e293b },
  camazotz:        { armor: 0x312e81, cloth: 0x18181b, metal: 0xf59e0b, glow: 0xf43f5e, skin: 0xd4a488, cape: 0x1e1b4b },
  kukulkan:        { armor: 0x059669, cloth: 0x0e7490, metal: 0xfacc15, glow: 0x34d399, skin: 0xe2b288, cape: 0x047857 },
  ixchel:          { armor: 0x0891b2, cloth: 0xf8fafc, metal: 0xe2e8f0, glow: 0x67e8f9, skin: 0xe8bc98, cape: 0x1d4ed8 },
  quetzalcoatl:    { armor: 0x0d9488, cloth: 0xd97706, metal: 0xfacc15, glow: 0x2dd4bf, skin: 0xe8b88c, cape: 0x059669 },
  hunahpu:         { armor: 0xb45309, cloth: 0x0d9488, metal: 0xfbbf24, glow: 0x34d399, skin: 0xdca478, cape: 0x991b1b },
  kinich:          { armor: 0xd97706, cloth: 0x991b1b, metal: 0xfacc15, glow: 0xfde047, skin: 0xd89c6c, cape: 0xb45309 },
  // === 阿瓦隆圓桌 (8) ===
  gawain:          { armor: 0xf8fafc, cloth: 0x059669, metal: 0xfacc15, glow: 0xfef08a, skin: 0xf6d8c0, cape: 0x047857 },
  lady_lake:       { armor: 0x0284c7, cloth: 0xe0f2fe, metal: 0xe2e8f0, glow: 0x67e8f9, skin: 0xf8e6dc, cape: 0x0369a1 },
  lancelot:        { armor: 0xcbd5e1, cloth: 0x1d4ed8, metal: 0xf8fafc, glow: 0x93c5fd, skin: 0xf4d6c4, cape: 0x1e3a8a },
  king_arthur:     { armor: 0x1e40af, cloth: 0xb91c1c, metal: 0xfacc15, glow: 0xfef08a, skin: 0xf6d9c2, cape: 0x991b1b },
  morgan_le_fay:   { armor: 0x4c1d95, cloth: 0x18181b, metal: 0xcbd5e1, glow: 0xc084fc, skin: 0xf5dce2, cape: 0x3b0764 },
  merlin:          { armor: 0x312e81, cloth: 0x1e1b4b, metal: 0xfacc15, glow: 0x818cf8, skin: 0xf0d6c6, cape: 0x1d4ed8 },
  tristan:         { armor: 0x065f46, cloth: 0x1e293b, metal: 0xfbbf24, glow: 0x6ee7b7, skin: 0xf4d2bc, cape: 0x047857 },
  mordred:         { armor: 0x18181b, cloth: 0x991b1b, metal: 0xf59e0b, glow: 0xf43f5e, skin: 0xf4d4c6, cape: 0x7f1d1d },
  // === 斯拉夫寒冬 (8) ===
  veles:           { armor: 0x065f46, cloth: 0x78350f, metal: 0xfbbf24, glow: 0x34d399, skin: 0xebc6a8, cape: 0x064e3b },
  belobog:         { armor: 0xf8fafc, cloth: 0xfef3c7, metal: 0xfacc15, glow: 0xfef08a, skin: 0xf6dcc8, cape: 0xd97706 },
  svarog:          { armor: 0xb45309, cloth: 0x991b1b, metal: 0xf59e0b, glow: 0xff6b35, skin: 0xebc2a0, cape: 0x7f1d1d },
  perun:           { armor: 0x1e3a8a, cloth: 0x0f172a, metal: 0xfacc15, glow: 0x38bdf8, skin: 0xefd0b8, cape: 0x1d4ed8 },
  morana:          { armor: 0xe0f2fe, cloth: 0x0284c7, metal: 0xf8fafc, glow: 0x67e8f9, skin: 0xf8e8e4, cape: 0x0369a1 },
  chernobog:       { armor: 0x0f172a, cloth: 0x3b0764, metal: 0x94a3b8, glow: 0xa855f7, skin: 0xd6ced8, cape: 0x1e1b4b },
  baba_yaga:       { armor: 0x047857, cloth: 0x991b1b, metal: 0xfbbf24, glow: 0x4ade80, skin: 0xf2d4c2, cape: 0x7f1d1d },
  firebird_zhar:   { armor: 0xdc2626, cloth: 0xf59e0b, metal: 0xfde047, glow: 0xff6b35, skin: 0xf9dfd0, cape: 0xb91c1c },
});

const STAR_SCALE = Object.freeze({ 1: 0.66, 2: 0.76, 3: 0.88 });
const STAR_AURA_COLOR = Object.freeze({ 1: 0x94a3b8, 2: 0x60a5fa, 3: 0xfacc15 });

function makeMat(color, { emissive = 0x000000, emissiveIntensity = 0, metalness = 0.25, roughness = 0.5, flatShading = false, transparent = false, opacity = 1 } = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity,
    metalness,
    roughness,
    flatShading,
    transparent,
    opacity,
  });
}

function addMesh(parent, geo, mat, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, castShadow = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.scale.set(sx, sy, sz);
  m.castShadow = castShadow;
  parent.add(m);
  return m;
}

/**
 * 替 16 位神話英雄分別打造專屬頭冠／面具、背部光輪／羽翼與雙手神兵
 */
function decorateHeroIdentity({ heroId, headGroup, torsoGroup, leftArm, rightArm, orbitGroup, mats }) {
  const { metalMat, glowMat, clothMat, darkMat, whiteMat } = mats;

  switch (heroId) {
    case 'sun_wukong': {
      // 紫金冠＋雙長雉翎
      addMesh(headGroup, new THREE.TorusGeometry(0.21, 0.032, 8, 16), metalMat, { y: 0.12, rx: Math.PI / 2 });
      addMesh(headGroup, new THREE.CylinderGeometry(0.11, 0.14, 0.12, 6), metalMat, { y: 0.22 });
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.035, 0.65, 5), clothMat, {
          x: s * 0.14, y: 0.44, z: -0.18, rx: -0.75, rz: -s * 0.35,
        });
      }
      // 捲曲靈猴尾
      addMesh(torsoGroup, new THREE.TorusGeometry(0.18, 0.032, 6, 12, Math.PI * 1.3), metalMat, {
        y: 0.28, z: -0.26, ry: Math.PI / 2,
      });
      // 如意金箍棒（兩端金箍發光）
      addMesh(rightArm, new THREE.CylinderGeometry(0.04, 0.04, 1.55, 8), clothMat, { y: -0.18, z: 0.16, rx: 0.35 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.055, 0.055, 0.24, 8), glowMat, { y: 0.44, z: 0.38, rx: 0.35 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.055, 0.055, 0.24, 8), glowMat, { y: -0.8, z: -0.06, rx: 0.35 });
      break;
    }

    case 'nezha': {
      // 哪吒雙髮髻
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.SphereGeometry(0.095, 8, 8), darkMat, { x: s * 0.17, y: 0.18, z: -0.02 });
        addMesh(headGroup, new THREE.TorusGeometry(0.085, 0.02, 6, 12), clothMat, { x: s * 0.17, y: 0.18, z: -0.02, ry: Math.PI / 2 });
      }
      // 浮空混天綾弧帶
      addMesh(torsoGroup, new THREE.TorusGeometry(0.46, 0.038, 8, 22, Math.PI * 1.4), clothMat, {
        y: 0.85, z: -0.1, rx: 0.35, rz: -0.6,
      });
      // 腳下雙風火輪
      for (const s of [-1, 1]) {
        addMesh(torsoGroup, new THREE.TorusGeometry(0.17, 0.04, 8, 16), glowMat, {
          x: s * 0.24, y: 0.14, z: 0.02, ry: Math.PI / 2,
        });
      }
      // 乾坤圈（左手）＋火尖槍（右手）
      addMesh(leftArm, new THREE.TorusGeometry(0.16, 0.028, 8, 16), metalMat, { y: -0.22, z: 0.14 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.028, 0.028, 1.48, 6), metalMat, { y: -0.1, z: 0.18, rx: 0.3 });
      addMesh(rightArm, new THREE.ConeGeometry(0.075, 0.28, 6), glowMat, { y: 0.62, z: 0.4, rx: 0.3 });
      break;
    }

    case 'nine_tailed_fox': {
      // 尖狐耳
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.075, 0.24, 5), whiteMat, { x: s * 0.13, y: 0.24, rz: -s * 0.25 });
      }
      // 7 條扇形發光靈尾光輪
      for (let i = -3; i <= 3; i += 1) {
        const angle = i * 0.28;
        addMesh(torsoGroup, new THREE.ConeGeometry(0.095, 0.78, 6), i % 2 === 0 ? whiteMat : glowMat, {
          x: Math.sin(angle) * 0.42,
          y: 0.68 + Math.cos(angle) * 0.26,
          z: -0.34,
          rx: -0.45,
          rz: -angle,
        });
      }
      // 懸浮青丘妖火寶珠
      addMesh(orbitGroup, new THREE.OctahedronGeometry(0.15, 0), glowMat, { x: 0.46, y: 0.96, z: 0.22 });
      break;
    }

    case 'zeus': {
      // 奧林匹斯月桂金冠＋銀白威嚴長鬚
      addMesh(headGroup, new THREE.TorusGeometry(0.21, 0.032, 8, 16), metalMat, { y: 0.12, rx: Math.PI / 2 });
      for (let i = -2; i <= 2; i += 1) {
        addMesh(headGroup, new THREE.ConeGeometry(0.04, 0.14, 4), metalMat, {
          x: i * 0.07, y: 0.22, z: 0.12, rx: -0.25,
        });
      }
      addMesh(headGroup, new THREE.ConeGeometry(0.14, 0.28, 6), whiteMat, { y: -0.14, z: 0.12, rx: Math.PI });
      // 主神天雷巨杖（鋸齒雷電）
      addMesh(rightArm, new THREE.ConeGeometry(0.09, 0.55, 4), glowMat, { y: 0.22, z: 0.22, rz: -0.25 });
      addMesh(rightArm, new THREE.ConeGeometry(0.08, 0.55, 4), glowMat, { y: -0.12, z: 0.16, rz: 0.25, rx: Math.PI });
      addMesh(orbitGroup, new THREE.TorusGeometry(0.45, 0.02, 6, 18), glowMat, { y: 1.05, rx: Math.PI / 2 });
      break;
    }

    case 'athena': {
      // 科林斯高羽冠戰盔
      addMesh(headGroup, new THREE.CylinderGeometry(0.21, 0.22, 0.22, 8), metalMat, { y: 0.06 });
      addMesh(headGroup, new THREE.BoxGeometry(0.07, 0.26, 0.44), clothMat, { y: 0.28, z: -0.04 });
      // 左手多層雅典娜神盾（帶發光徽記）
      addMesh(leftArm, new THREE.CylinderGeometry(0.36, 0.36, 0.08, 12), metalMat, { x: -0.12, y: -0.16, z: 0.22, rx: Math.PI / 2 });
      addMesh(leftArm, new THREE.SphereGeometry(0.12, 8, 8), glowMat, { x: -0.12, y: -0.16, z: 0.28 });
      // 右手神殿長矛
      addMesh(rightArm, new THREE.CylinderGeometry(0.028, 0.028, 1.58, 6), metalMat, { y: -0.05, z: 0.16, rx: 0.24 });
      addMesh(rightArm, new THREE.ConeGeometry(0.075, 0.28, 5), glowMat, { y: 0.72, z: 0.34, rx: 0.24 });
      break;
    }

    case 'poseidon': {
      // 珊瑚海王金冠＋海浪銀鬚
      for (let i = -2; i <= 2; i += 1) {
        addMesh(headGroup, new THREE.ConeGeometry(0.045, 0.22, 5), metalMat, {
          x: i * 0.08, y: 0.23, z: 0.05, rz: -i * 0.18,
        });
      }
      addMesh(headGroup, new THREE.ConeGeometry(0.14, 0.25, 6), whiteMat, { y: -0.13, z: 0.12, rx: Math.PI });
      // 三叉海神戟
      addMesh(rightArm, new THREE.CylinderGeometry(0.032, 0.032, 1.55, 6), metalMat, { y: -0.05, z: 0.18, rx: 0.25 });
      addMesh(rightArm, new THREE.BoxGeometry(0.34, 0.055, 0.055), metalMat, { y: 0.64, z: 0.36, rx: 0.25 });
      for (const ox of [-0.14, 0, 0.14]) {
        addMesh(rightArm, new THREE.ConeGeometry(0.04, ox === 0 ? 0.34 : 0.24, 5), glowMat, {
          x: ox, y: ox === 0 ? 0.84 : 0.78, z: 0.4, rx: 0.25,
        });
      }
      break;
    }

    case 'thor': {
      // 翼盔＋紅棕長鬚
      addMesh(headGroup, new THREE.SphereGeometry(0.22, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), metalMat, { y: 0.04 });
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.BoxGeometry(0.24, 0.14, 0.04), whiteMat, { x: s * 0.24, y: 0.16, rz: s * 0.45 });
      }
      addMesh(headGroup, new THREE.BoxGeometry(0.2, 0.18, 0.12), clothMat, { y: -0.14, z: 0.12 });
      // 雷神之錘（Mjolnir）
      addMesh(rightArm, new THREE.CylinderGeometry(0.038, 0.038, 0.65, 6), darkMat, { y: -0.12, z: 0.2, rx: 0.55 });
      addMesh(rightArm, new THREE.BoxGeometry(0.38, 0.24, 0.24), metalMat, { y: 0.14, z: 0.38, rx: 0.55 });
      addMesh(rightArm, new THREE.BoxGeometry(0.41, 0.07, 0.26), glowMat, { y: 0.14, z: 0.38, rx: 0.55 });
      break;
    }

    case 'loki': {
      // 標誌性彎曲雙金角頭冠
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.TorusGeometry(0.22, 0.034, 6, 12, Math.PI * 0.75), metalMat, {
          x: s * 0.12, y: 0.24, z: 0.06, ry: s * 0.4, rz: s > 0 ? -0.4 : 1.1,
        });
      }
      // 雙手霜翠飛刃
      for (const arm of [leftArm, rightArm]) {
        addMesh(arm, new THREE.ConeGeometry(0.06, 0.52, 4), glowMat, { y: -0.22, z: 0.28, rx: Math.PI / 2 });
      }
      break;
    }

    case 'valkyrie': {
      // 銀金翼盔＋三層羽翼
      addMesh(headGroup, new THREE.SphereGeometry(0.22, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), metalMat, { y: 0.04 });
      for (const s of [-1, 1]) {
        for (let k = 0; k < 3; k += 1) {
          addMesh(torsoGroup, new THREE.BoxGeometry(0.46 - k * 0.08, 0.14, 0.04), k === 0 ? whiteMat : metalMat, {
            x: s * (0.42 - k * 0.04),
            y: 0.96 - k * 0.18,
            z: -0.28,
            ry: -s * 0.32,
            rz: -s * (0.28 - k * 0.14),
          });
        }
      }
      // 盧恩聖劍
      addMesh(rightArm, new THREE.BoxGeometry(0.07, 1.05, 0.03), glowMat, { y: 0.12, z: 0.22, rx: 0.3 });
      addMesh(rightArm, new THREE.BoxGeometry(0.26, 0.06, 0.08), metalMat, { y: -0.26, z: 0.12, rx: 0.3 });
      break;
    }

    case 'anubis': {
      // 黑曜石豺狼尖吻＋高聳金邊雙耳
      addMesh(headGroup, new THREE.BoxGeometry(0.14, 0.12, 0.24), darkMat, { y: -0.02, z: 0.16 });
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.065, 0.38, 4), darkMat, { x: s * 0.11, y: 0.3, rz: -s * 0.12 });
        addMesh(headGroup, new THREE.ConeGeometry(0.035, 0.28, 4), metalMat, { x: s * 0.11, y: 0.28, z: 0.03, rz: -s * 0.12 });
      }
      // 冥界神杖（帶發光生命之符圓環）
      addMesh(rightArm, new THREE.CylinderGeometry(0.032, 0.032, 1.48, 6), metalMat, { y: -0.08, z: 0.16, rx: 0.22 });
      addMesh(rightArm, new THREE.TorusGeometry(0.13, 0.03, 6, 12), glowMat, { y: 0.66, z: 0.32 });
      break;
    }

    case 'horus': {
      // 隼鷹戰盔＋金色背翼＋太陽長弓
      addMesh(headGroup, new THREE.ConeGeometry(0.09, 0.2, 4), metalMat, { y: 0.0, z: 0.2, rx: Math.PI / 2 });
      addMesh(headGroup, new THREE.SphereGeometry(0.11, 8, 8), glowMat, { y: 0.26 });
      for (const s of [-1, 1]) {
        addMesh(torsoGroup, new THREE.BoxGeometry(0.42, 0.24, 0.05), metalMat, {
          x: s * 0.38, y: 0.84, z: -0.26, ry: -s * 0.35, rz: -s * 0.25,
        });
      }
      addMesh(leftArm, new THREE.TorusGeometry(0.46, 0.036, 8, 16, Math.PI), metalMat, { y: -0.05, z: 0.22, rz: -Math.PI / 2 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.022, 0.022, 0.72, 6), glowMat, { y: -0.05, z: 0.28, rx: Math.PI / 2 });
      break;
    }

    case 'ra': {
      // 巨型熾熱日輪＋雙蛇彎角冠
      addMesh(headGroup, new THREE.TorusGeometry(0.24, 0.032, 8, 16, Math.PI), metalMat, { y: 0.26, rz: Math.PI });
      addMesh(orbitGroup, new THREE.SphereGeometry(0.24, 14, 14), glowMat, { y: 1.56 });
      addMesh(orbitGroup, new THREE.TorusGeometry(0.36, 0.025, 6, 16), metalMat, { y: 1.56 });
      // 太陽聖杖
      addMesh(rightArm, new THREE.CylinderGeometry(0.035, 0.035, 1.55, 6), metalMat, { y: -0.05, z: 0.16, rx: 0.2 });
      addMesh(rightArm, new THREE.OctahedronGeometry(0.15, 0), glowMat, { y: 0.72, z: 0.32 });
      break;
    }

    case 'amaterasu': {
      // 巨型八咫鏡太陽神輪＋8 道放射金芒
      addMesh(orbitGroup, new THREE.TorusGeometry(0.56, 0.045, 8, 24), glowMat, { y: 1.05, z: -0.3 });
      for (let i = 0; i < 8; i += 1) {
        const a = (Math.PI * 2 * i) / 8;
        addMesh(orbitGroup, new THREE.ConeGeometry(0.045, 0.24, 4), metalMat, {
          x: Math.cos(a) * 0.7,
          y: 1.05 + Math.sin(a) * 0.7,
          z: -0.3,
          rz: a - Math.PI / 2,
        });
      }
      addMesh(rightArm, new THREE.OctahedronGeometry(0.14, 0), glowMat, { y: -0.1, z: 0.24 });
      break;
    }

    case 'susanoo': {
      // 侍大將兜帽＋新月前立＋天叢雲太刀
      addMesh(headGroup, new THREE.CylinderGeometry(0.22, 0.25, 0.2, 8), darkMat, { y: 0.08 });
      addMesh(headGroup, new THREE.TorusGeometry(0.2, 0.03, 6, 12, Math.PI), metalMat, { y: 0.24, z: 0.16, rz: Math.PI });
      addMesh(rightArm, new THREE.BoxGeometry(0.06, 1.48, 0.028), glowMat, { y: 0.24, z: 0.24, rx: 0.32 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.09, 0.09, 0.03, 8), metalMat, { y: -0.34, z: 0.06, rx: 0.32 });
      break;
    }

    case 'tsukuyomi': {
      // 浮空弦月光輪＋月影雙輪
      addMesh(orbitGroup, new THREE.TorusGeometry(0.48, 0.055, 8, 18, Math.PI * 1.15), glowMat, {
        y: 1.18, z: -0.26, rz: 0.55,
      });
      addMesh(leftArm, new THREE.TorusGeometry(0.32, 0.032, 8, 16, Math.PI * 1.3), glowMat, { y: -0.1, z: 0.22, rz: -0.5 });
      addMesh(rightArm, new THREE.ConeGeometry(0.045, 0.65, 4), metalMat, { y: -0.1, z: 0.28, rx: Math.PI / 2 });
      break;
    }

    case 'orochi': {
      // 五首蛇龍冠＋背脊毒焰蛇角
      for (let i = -2; i <= 2; i += 1) {
        addMesh(torsoGroup, new THREE.ConeGeometry(0.085, 0.56, 5), i % 2 === 0 ? glowMat : darkMat, {
          x: i * 0.16,
          y: 1.15 + (2 - Math.abs(i)) * 0.08,
          z: -0.22,
          rx: 0.3,
          rz: -i * 0.28,
        });
      }
      addMesh(rightArm, new THREE.OctahedronGeometry(0.16, 0), glowMat, { y: -0.15, z: 0.24 });
      addMesh(leftArm, new THREE.OctahedronGeometry(0.16, 0), glowMat, { y: -0.15, z: 0.24 });
      break;
    }

    case 'pangu': {
      // 盤古：巨型開天翡翠金斧＋背後翠金創世雲環
      addMesh(headGroup, new THREE.ConeGeometry(0.06, 0.26, 6), metalMat, { x: -0.14, y: 0.24, rz: 0.3 });
      addMesh(headGroup, new THREE.ConeGeometry(0.06, 0.26, 6), metalMat, { x: 0.14, y: 0.24, rz: -0.3 });
      addMesh(orbitGroup, new THREE.TorusGeometry(0.54, 0.055, 8, 24), glowMat, { y: 1.12, z: -0.28 });
      // 右手巨型雙刃開天神斧
      addMesh(rightArm, new THREE.CylinderGeometry(0.045, 0.045, 1.48, 8), darkMat, { y: -0.05, z: 0.22, rx: 0.22 });
      addMesh(rightArm, new THREE.BoxGeometry(0.56, 0.42, 0.07), glowMat, { y: 0.42, z: 0.32, rx: 0.22 });
      addMesh(rightArm, new THREE.BoxGeometry(0.62, 0.12, 0.09), metalMat, { y: 0.42, z: 0.32, rx: 0.22 });
      break;
    }

    case 'apollo': {
      // 阿波羅：黃金月桂冠＋背後耀眼日輪＋黃金太陽長弓
      addMesh(headGroup, new THREE.TorusGeometry(0.26, 0.04, 8, 20), metalMat, { y: 0.18, rx: Math.PI / 2 });
      addMesh(orbitGroup, new THREE.TorusGeometry(0.5, 0.045, 8, 24), glowMat, { y: 1.18, z: -0.26 });
      // 左手太陽長弓＋右手熾金光箭
      addMesh(leftArm, new THREE.TorusGeometry(0.46, 0.042, 8, 18, Math.PI * 1.15), metalMat, {
        y: -0.06, z: 0.26, ry: Math.PI / 2, rz: -Math.PI * 0.55,
      });
      addMesh(rightArm, new THREE.ConeGeometry(0.05, 0.78, 6), glowMat, { y: -0.08, z: 0.34, rx: Math.PI / 2 });
      break;
    }

    case 'odin': {
      // 奧丁：獨眼金飾＋雙影渡鴉肩翼＋雷霆神槍岡格尼爾
      addMesh(headGroup, new THREE.TorusGeometry(0.27, 0.032, 8, 18), metalMat, { y: 0.14, rx: Math.PI / 2 });
      for (const s of [-1, 1]) {
        addMesh(orbitGroup, new THREE.ConeGeometry(0.11, 0.34, 5), darkMat, {
          x: s * 0.52, y: 1.32, z: -0.18, rx: 0.35, rz: -s * 0.45,
        });
      }
      addMesh(rightArm, new THREE.CylinderGeometry(0.038, 0.038, 1.62, 8), metalMat, { y: 0.05, z: 0.2, rx: 0.14 });
      addMesh(rightArm, new THREE.ConeGeometry(0.11, 0.42, 4), glowMat, { y: 0.92, z: 0.32, rx: 0.14 });
      break;
    }

    case 'osiris': {
      // 歐西里斯：法老高冠＋背後翡翠安卡光環＋浮空雙魂刃
      addMesh(headGroup, new THREE.CylinderGeometry(0.16, 0.22, 0.38, 8), darkMat, { y: 0.36 });
      addMesh(headGroup, new THREE.TorusGeometry(0.22, 0.035, 8, 16), metalMat, { y: 0.22, rx: Math.PI / 2 });
      addMesh(orbitGroup, new THREE.TorusGeometry(0.52, 0.04, 8, 24), glowMat, { y: 1.12, z: -0.26 });
      for (const s of [-1, 1]) {
        addMesh(orbitGroup, new THREE.ConeGeometry(0.055, 0.46, 4), glowMat, {
          x: s * 0.56, y: 0.96, z: 0.16, rx: Math.PI / 2,
        });
      }
      addMesh(rightArm, new THREE.CylinderGeometry(0.036, 0.036, 1.38, 8), metalMat, { y: 0.02, z: 0.22, rx: 0.18 });
      addMesh(rightArm, new THREE.TorusGeometry(0.11, 0.026, 8, 14), glowMat, { y: 0.72, z: 0.34 });
      break;
    }

    case 'izanagi': {
      // 伊邪那岐：高天原創世玉冠＋背後碧玉勾玉光環＋天沼神矛
      addMesh(headGroup, new THREE.TorusGeometry(0.24, 0.032, 8, 18), metalMat, { y: 0.14, rx: Math.PI / 2 });
      addMesh(orbitGroup, new THREE.TorusGeometry(0.56, 0.042, 8, 24), glowMat, { y: 1.15, z: -0.25 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.036, 0.036, 1.72, 10), metalMat, { y: 0.08, z: 0.22, rx: 0.14 });
      addMesh(rightArm, new THREE.OctahedronGeometry(0.15, 0), glowMat, { y: 0.96, z: 0.34 });
      break;
    }

    case 'enkidu': {
      // 恩奇都：雙臂纏繞黃金天之鎖＋青金石額環
      addMesh(headGroup, new THREE.TorusGeometry(0.23, 0.024, 8, 16), metalMat, { y: 0.1, rx: Math.PI / 2 });
      for (const arm of [leftArm, rightArm]) {
        addMesh(arm, new THREE.TorusGeometry(0.13, 0.024, 8, 14), glowMat, { y: -0.22, rx: Math.PI / 2 });
        addMesh(arm, new THREE.TorusGeometry(0.15, 0.02, 8, 14), metalMat, { y: -0.34, rx: Math.PI / 3 });
      }
      break;
    }

    case 'ishtar': {
      // 伊什塔爾：八芒金星冠＋彎月天舟金弓
      addMesh(headGroup, new THREE.TorusGeometry(0.22, 0.026, 8, 16), metalMat, { y: 0.15, rx: Math.PI / 2 });
      addMesh(headGroup, new THREE.OctahedronGeometry(0.09, 0), glowMat, { y: 0.28, z: 0.14 });
      addMesh(leftArm, new THREE.TorusGeometry(0.44, 0.038, 8, 18, Math.PI * 1.15), metalMat, {
        y: -0.05, z: 0.26, ry: Math.PI / 2, rz: -Math.PI * 0.55,
      });
      addMesh(rightArm, new THREE.ConeGeometry(0.045, 0.72, 6), glowMat, { y: -0.08, z: 0.32, rx: Math.PI / 2 });
      break;
    }

    case 'marduk': {
      // 馬爾杜克：雙翼巴比倫金冠＋風暴創世雷杖
      addMesh(headGroup, new THREE.CylinderGeometry(0.18, 0.22, 0.28, 8), metalMat, { y: 0.24 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.038, 0.038, 1.54, 10), metalMat, { y: 0.04, z: 0.2, rx: 0.18 });
      addMesh(rightArm, new THREE.TorusGeometry(0.18, 0.032, 8, 16), glowMat, { y: 0.84, z: 0.34 });
      addMesh(rightArm, new THREE.OctahedronGeometry(0.1, 0), glowMat, { y: 0.84, z: 0.34 });
      break;
    }

    case 'gilgamesh': {
      // 吉爾伽美什：烏魯克王冠＋背後 4 道浮空黃金天門神兵陣
      addMesh(headGroup, new THREE.TorusGeometry(0.24, 0.034, 8, 18), metalMat, { y: 0.15, rx: Math.PI / 2 });
      for (let w = -1.5; w <= 1.5; w += 1) {
        addMesh(orbitGroup, new THREE.TorusGeometry(0.18, 0.025, 6, 14), glowMat, {
          x: w * 0.34, y: 1.18 + (1.5 - Math.abs(w)) * 0.18, z: -0.32,
        });
        addMesh(orbitGroup, new THREE.ConeGeometry(0.048, 0.52, 4), metalMat, {
          x: w * 0.34, y: 1.18 + (1.5 - Math.abs(w)) * 0.18, z: -0.2, rx: Math.PI / 2,
        });
      }
      addMesh(rightArm, new THREE.CylinderGeometry(0.042, 0.042, 1.38, 8), glowMat, { y: -0.05, z: 0.24, rx: 0.24 });
      break;
    }

    // === 東方天庭擴充 (4) ===
    case 'nuwa': {
      // 女媧：仙髻步搖＋背後 5 顆五彩補天神石環＋翠玉補天杖
      addMesh(headGroup, new THREE.SphereGeometry(0.11, 10, 8), darkMat, { y: 0.28, z: -0.04 });
      addMesh(headGroup, new THREE.TorusGeometry(0.2, 0.024, 8, 16), metalMat, { y: 0.16, rx: Math.PI / 2 });
      for (let i = 0; i < 5; i += 1) {
        const a = -Math.PI * 0.35 + (i / 4) * Math.PI * 0.7;
        addMesh(orbitGroup, new THREE.OctahedronGeometry(0.095, 0), i % 2 === 0 ? glowMat : metalMat, {
          x: Math.sin(a) * 0.56, y: 1.12 + Math.cos(a) * 0.36, z: -0.26,
        });
      }
      addMesh(rightArm, new THREE.CylinderGeometry(0.034, 0.034, 1.52, 8), metalMat, { y: 0.06, z: 0.2, rx: 0.16 });
      addMesh(rightArm, new THREE.OctahedronGeometry(0.13, 0), glowMat, { y: 0.84, z: 0.32 });
      break;
    }

    case 'fuxi': {
      // 伏羲：八卦玉冠＋背後太極陰陽雙環＋八卦羅盤法杖
      addMesh(headGroup, new THREE.CylinderGeometry(0.1, 0.14, 0.18, 8), metalMat, { y: 0.25 });
      addMesh(orbitGroup, new THREE.TorusGeometry(0.5, 0.034, 8, 22), whiteMat, { y: 1.12, z: -0.25 });
      addMesh(orbitGroup, new THREE.TorusGeometry(0.36, 0.03, 8, 20), darkMat, { y: 1.12, z: -0.23 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.034, 0.034, 1.48, 8), metalMat, { y: 0.04, z: 0.2, rx: 0.16 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.2, 0.2, 0.04, 8), glowMat, { y: 0.8, z: 0.32, rx: Math.PI / 2 });
      break;
    }

    case 'houyi': {
      // 后羿：射日赤金大弓＋落日火箭＋赤金翎羽額飾
      addMesh(headGroup, new THREE.TorusGeometry(0.22, 0.024, 8, 16), metalMat, { y: 0.12, rx: Math.PI / 2 });
      addMesh(headGroup, new THREE.ConeGeometry(0.05, 0.36, 5), clothMat, { y: 0.32, z: -0.06, rx: -0.35 });
      addMesh(leftArm, new THREE.TorusGeometry(0.48, 0.04, 8, 18, Math.PI * 1.18), metalMat, {
        y: -0.04, z: 0.28, ry: Math.PI / 2, rz: -Math.PI * 0.58,
      });
      addMesh(rightArm, new THREE.CylinderGeometry(0.024, 0.024, 0.78, 6), glowMat, { y: -0.06, z: 0.34, rx: Math.PI / 2 });
      addMesh(rightArm, new THREE.ConeGeometry(0.06, 0.18, 4), glowMat, { y: -0.06, z: 0.76, rx: Math.PI / 2 });
      break;
    }

    case 'yangjian': {
      // 楊戩：額心天眼寶石＋銀白戰將冠＋三尖兩刃神槍
      addMesh(headGroup, new THREE.OctahedronGeometry(0.055, 0), glowMat, { y: 0.08, z: 0.235 });
      addMesh(headGroup, new THREE.CylinderGeometry(0.11, 0.15, 0.2, 8), metalMat, { y: 0.26 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.036, 0.036, 1.66, 8), metalMat, { y: 0.08, z: 0.22, rx: 0.16 });
      addMesh(rightArm, new THREE.ConeGeometry(0.075, 0.38, 4), glowMat, { y: 0.96, z: 0.36, rx: 0.16 });
      for (const s of [-1, 1]) {
        addMesh(rightArm, new THREE.ConeGeometry(0.042, 0.26, 4), metalMat, {
          x: s * 0.1, y: 0.84, z: 0.34, rx: 0.16, rz: -s * 0.38,
        });
      }
      break;
    }

    // === 奧林匹斯擴充 (4) ===
    case 'hera': {
      // 赫拉：天后孔雀星冕＋孔雀羽光輪＋星辰權杖
      addMesh(headGroup, new THREE.TorusGeometry(0.23, 0.03, 8, 18), metalMat, { y: 0.15, rx: Math.PI / 2 });
      for (let i = -2; i <= 2; i += 1) {
        addMesh(orbitGroup, new THREE.ConeGeometry(0.055, 0.56, 6), i % 2 === 0 ? glowMat : clothMat, {
          x: i * 0.2, y: 1.18 + (2 - Math.abs(i)) * 0.08, z: -0.28, rz: -i * 0.24,
        });
      }
      addMesh(rightArm, new THREE.CylinderGeometry(0.034, 0.034, 1.54, 8), metalMat, { y: 0.05, z: 0.2, rx: 0.15 });
      addMesh(rightArm, new THREE.SphereGeometry(0.12, 10, 8), glowMat, { y: 0.84, z: 0.32 });
      break;
    }

    case 'hades': {
      // 黑帝斯：冥王暗影棘冠＋冥魂雙角光環＋冥府雙叉戟
      addMesh(headGroup, new THREE.TorusGeometry(0.23, 0.032, 8, 16), darkMat, { y: 0.15, rx: Math.PI / 2 });
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.055, 0.32, 5), glowMat, {
          x: s * 0.17, y: 0.28, z: 0.02, rz: -s * 0.35,
        });
      }
      addMesh(orbitGroup, new THREE.TorusGeometry(0.5, 0.032, 8, 20), glowMat, { y: 1.12, z: -0.26 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.038, 0.038, 1.62, 8), darkMat, { y: 0.06, z: 0.22, rx: 0.16 });
      for (const s of [-1, 1]) {
        addMesh(rightArm, new THREE.ConeGeometry(0.048, 0.38, 4), glowMat, {
          x: s * 0.11, y: 0.92, z: 0.36, rx: 0.16, rz: -s * 0.12,
        });
      }
      break;
    }

    case 'artemis': {
      // 阿爾忒彌斯：銀月彎冠＋銀月狩獵弓＋月華矢
      addMesh(headGroup, new THREE.TorusGeometry(0.15, 0.026, 8, 14, Math.PI * 1.25), glowMat, {
        y: 0.26, z: 0.08, rz: Math.PI * 0.88,
      });
      addMesh(leftArm, new THREE.TorusGeometry(0.46, 0.036, 8, 18, Math.PI * 1.18), whiteMat, {
        y: -0.04, z: 0.28, ry: Math.PI / 2, rz: -Math.PI * 0.58,
      });
      addMesh(rightArm, new THREE.ConeGeometry(0.045, 0.72, 6), glowMat, { y: -0.06, z: 0.34, rx: Math.PI / 2 });
      break;
    }

    case 'ares': {
      // 阿瑞斯：斯巴達高聳赤焰戰盔＋烈焰重劍＋血紅圓盾
      addMesh(headGroup, new THREE.CylinderGeometry(0.24, 0.24, 0.18, 10), darkMat, { y: 0.18 });
      addMesh(headGroup, new THREE.BoxGeometry(0.08, 0.28, 0.44), glowMat, { y: 0.36, z: -0.02 });
      addMesh(leftArm, new THREE.CylinderGeometry(0.32, 0.32, 0.06, 12), clothMat, { y: -0.14, z: 0.22, rx: Math.PI / 2 });
      addMesh(leftArm, new THREE.TorusGeometry(0.3, 0.028, 6, 16), metalMat, { y: -0.14, z: 0.25 });
      addMesh(rightArm, new THREE.BoxGeometry(0.13, 1.18, 0.05), glowMat, { y: 0.26, z: 0.26, rx: 0.24 });
      addMesh(rightArm, new THREE.BoxGeometry(0.34, 0.07, 0.09), metalMat, { y: -0.26, z: 0.14, rx: 0.24 });
      break;
    }

    // === 阿斯嘉特擴充 (4) ===
    case 'freya': {
      // 芙蕾雅：華納金羽頭環＋翡翠雙靈翼＋星輝祝福法杖
      addMesh(headGroup, new THREE.TorusGeometry(0.22, 0.026, 8, 16), metalMat, { y: 0.14, rx: Math.PI / 2 });
      for (const s of [-1, 1]) {
        addMesh(torsoGroup, new THREE.ConeGeometry(0.18, 0.76, 5), glowMat, {
          x: s * 0.42, y: 0.96, z: -0.22, rx: 0.28, rz: -s * 0.72,
        });
      }
      addMesh(rightArm, new THREE.CylinderGeometry(0.034, 0.034, 1.48, 8), metalMat, { y: 0.04, z: 0.2, rx: 0.16 });
      addMesh(rightArm, new THREE.OctahedronGeometry(0.13, 0), glowMat, { y: 0.82, z: 0.32 });
      break;
    }

    case 'heimdall': {
      // 海姆達爾：雙長角金盔＋彩虹橋號角＋虹光大劍
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.06, 0.42, 6), metalMat, {
          x: s * 0.22, y: 0.26, z: 0.02, rz: -s * 0.65,
        });
      }
      addMesh(leftArm, new THREE.ConeGeometry(0.16, 0.56, 10), metalMat, { y: -0.06, z: 0.26, rx: Math.PI / 2.2 });
      addMesh(leftArm, new THREE.TorusGeometry(0.15, 0.026, 8, 16), glowMat, { y: 0.04, z: 0.52 });
      addMesh(rightArm, new THREE.BoxGeometry(0.11, 1.15, 0.045), glowMat, { y: 0.22, z: 0.26, rx: 0.22 });
      addMesh(rightArm, new THREE.BoxGeometry(0.32, 0.06, 0.08), metalMat, { y: -0.28, z: 0.14, rx: 0.22 });
      break;
    }

    case 'tyr': {
      // 提爾：盧恩戰盔＋北歐巨盾＋正義重劍
      addMesh(headGroup, new THREE.CylinderGeometry(0.22, 0.24, 0.18, 10), metalMat, { y: 0.18 });
      addMesh(headGroup, new THREE.ConeGeometry(0.07, 0.24, 4), glowMat, { y: 0.34 });
      addMesh(leftArm, new THREE.CylinderGeometry(0.34, 0.34, 0.06, 10), metalMat, { y: -0.14, z: 0.22, rx: Math.PI / 2 });
      addMesh(leftArm, new THREE.OctahedronGeometry(0.09, 0), glowMat, { y: -0.14, z: 0.28 });
      addMesh(rightArm, new THREE.BoxGeometry(0.12, 1.16, 0.045), whiteMat, { y: 0.24, z: 0.26, rx: 0.22 });
      addMesh(rightArm, new THREE.BoxGeometry(0.34, 0.06, 0.08), metalMat, { y: -0.26, z: 0.14, rx: 0.22 });
      break;
    }

    case 'fenrir': {
      // 芬里爾：雙狼耳＋斷裂黃金神鏈＋雙冰藍利爪
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.08, 0.28, 4), darkMat, {
          x: s * 0.15, y: 0.28, z: 0.02, rz: -s * 0.22,
        });
        addMesh(orbitGroup, new THREE.TorusGeometry(0.14, 0.028, 6, 12), metalMat, {
          x: s * 0.36, y: 0.74, z: -0.28, rx: 0.5,
        });
      }
      for (const arm of [leftArm, rightArm]) {
        for (const c of [-0.06, 0, 0.06]) {
          addMesh(arm, new THREE.ConeGeometry(0.024, 0.42, 4), glowMat, {
            x: c, y: -0.34, z: 0.24, rx: Math.PI / 2,
          });
        }
      }
      break;
    }

    // === 太陽神殿擴充 (4) ===
    case 'isis': {
      // 伊西斯：牛角太陽圓盤冠＋雙展黃金聖翼＋安卡法杖
      addMesh(headGroup, new THREE.SphereGeometry(0.1, 10, 8), glowMat, { y: 0.32 });
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.04, 0.32, 6), metalMat, {
          x: s * 0.14, y: 0.3, rz: -s * 0.32,
        });
        addMesh(torsoGroup, new THREE.BoxGeometry(0.56, 0.2, 0.04), metalMat, {
          x: s * 0.46, y: 0.96, z: -0.2, rz: -s * 0.28,
        });
      }
      addMesh(rightArm, new THREE.CylinderGeometry(0.032, 0.032, 1.46, 8), metalMat, { y: 0.04, z: 0.2, rx: 0.16 });
      addMesh(rightArm, new THREE.TorusGeometry(0.11, 0.024, 8, 14), glowMat, { y: 0.8, z: 0.32 });
      break;
    }

    case 'set': {
      // 賽特：雙尖胡狼耳＋赤嵐砂暴背環＋血紅戰鐮斧
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.BoxGeometry(0.06, 0.32, 0.08), darkMat, {
          x: s * 0.14, y: 0.3, rz: -s * 0.16,
        });
      }
      addMesh(orbitGroup, new THREE.TorusGeometry(0.48, 0.036, 8, 18), glowMat, { y: 1.06, z: -0.24 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.038, 0.038, 1.56, 8), darkMat, { y: 0.06, z: 0.22, rx: 0.18 });
      addMesh(rightArm, new THREE.TorusGeometry(0.24, 0.048, 6, 12, Math.PI * 0.9), glowMat, {
        y: 0.76, z: 0.38, ry: Math.PI / 2,
      });
      break;
    }

    case 'bastet': {
      // 巴斯特：黃金貓耳＋靈貓尾＋雙手月影利爪
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.075, 0.24, 4), metalMat, {
          x: s * 0.15, y: 0.28, z: 0.02, rz: -s * 0.2,
        });
      }
      addMesh(torsoGroup, new THREE.TorusGeometry(0.18, 0.03, 6, 12, Math.PI * 1.25), metalMat, {
        y: 0.32, z: -0.26, ry: Math.PI / 2,
      });
      for (const arm of [leftArm, rightArm]) {
        addMesh(arm, new THREE.ConeGeometry(0.04, 0.44, 4), glowMat, { y: -0.34, z: 0.22, rx: Math.PI / 2 });
        addMesh(arm, new THREE.ConeGeometry(0.03, 0.36, 4), metalMat, { x: 0.06, y: -0.34, z: 0.22, rx: Math.PI / 2 });
      }
      break;
    }

    case 'thoth': {
      // 托特：朱鷺月盤冠＋背後智慧石板＋月輪智慧杖
      addMesh(headGroup, new THREE.SphereGeometry(0.1, 10, 8), glowMat, { y: 0.3 });
      addMesh(headGroup, new THREE.ConeGeometry(0.045, 0.24, 6), metalMat, { y: 0.04, z: 0.28, rx: Math.PI / 2.2 });
      addMesh(leftArm, new THREE.BoxGeometry(0.26, 0.34, 0.05), glowMat, { y: -0.14, z: 0.26, rx: -0.3 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.032, 0.032, 1.5, 8), metalMat, { y: 0.04, z: 0.2, rx: 0.16 });
      addMesh(rightArm, new THREE.TorusGeometry(0.13, 0.024, 8, 14, Math.PI * 1.3), glowMat, { y: 0.82, z: 0.32 });
      break;
    }

    // === 高天原擴充 (3) ===
    case 'izanami': {
      // 伊邪那美：黃泉幽紫雙角花冠＋彼岸結界雙輪＋招魂杖
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.05, 0.28, 5), glowMat, {
          x: s * 0.16, y: 0.28, rz: -s * 0.28,
        });
      }
      addMesh(orbitGroup, new THREE.TorusGeometry(0.54, 0.034, 8, 22), glowMat, { y: 1.12, z: -0.26 });
      addMesh(orbitGroup, new THREE.TorusGeometry(0.38, 0.024, 8, 18), clothMat, { y: 1.12, z: -0.24 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.034, 0.034, 1.54, 8), darkMat, { y: 0.06, z: 0.2, rx: 0.16 });
      addMesh(rightArm, new THREE.OctahedronGeometry(0.14, 0), glowMat, { y: 0.86, z: 0.32 });
      break;
    }

    case 'kaguya': {
      // 輝夜姬：公主金簪花冠＋背後滿月銀盤＋蓬萊五彩玉枝
      addMesh(headGroup, new THREE.TorusGeometry(0.22, 0.026, 8, 16), metalMat, { y: 0.16, rx: Math.PI / 2 });
      addMesh(orbitGroup, new THREE.CylinderGeometry(0.46, 0.46, 0.03, 24), glowMat, { y: 1.16, z: -0.28, rx: Math.PI / 2 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.028, 0.028, 1.36, 8), metalMat, { y: 0.02, z: 0.22, rx: 0.2 });
      for (const dy of [0.54, 0.68, 0.8]) {
        addMesh(rightArm, new THREE.SphereGeometry(0.065, 8, 8), glowMat, { x: (dy - 0.68) * 0.8, y: dy, z: 0.34 });
      }
      break;
    }

    case 'shuten': {
      // 酒吞童子：雙紅鬼角＋背後大紅酒葫蘆＋鬼王狼牙巨棒
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.065, 0.32, 6), glowMat, {
          x: s * 0.15, y: 0.29, z: 0.04, rz: -s * 0.32,
        });
      }
      addMesh(torsoGroup, new THREE.SphereGeometry(0.18, 10, 8), clothMat, { x: -0.22, y: 0.72, z: -0.26 });
      addMesh(torsoGroup, new THREE.SphereGeometry(0.12, 10, 8), clothMat, { x: -0.22, y: 0.94, z: -0.26 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.11, 0.045, 1.44, 8), darkMat, { y: 0.14, z: 0.24, rx: 0.24 });
      addMesh(rightArm, new THREE.TorusGeometry(0.12, 0.025, 6, 12), metalMat, { y: 0.56, z: 0.34, rx: Math.PI / 2 });
      break;
    }

    // === 古巴比倫天門擴充 (4) ===
    case 'tiamat': {
      // 提亞馬特：原初雙龍角＋深海雙龍翼＋海母潮汐法杖
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.065, 0.38, 6), metalMat, {
          x: s * 0.18, y: 0.3, z: -0.02, rz: -s * 0.45,
        });
        addMesh(torsoGroup, new THREE.ConeGeometry(0.22, 0.86, 5), clothMat, {
          x: s * 0.48, y: 0.96, z: -0.24, rx: 0.24, rz: -s * 0.78,
        });
      }
      addMesh(rightArm, new THREE.CylinderGeometry(0.036, 0.036, 1.54, 8), metalMat, { y: 0.06, z: 0.2, rx: 0.16 });
      addMesh(rightArm, new THREE.SphereGeometry(0.14, 10, 8), glowMat, { y: 0.86, z: 0.32 });
      break;
    }

    case 'shamash': {
      // 沙瑪什：太陽八芒背輪＋正義太陽大弓＋審判光矢
      addMesh(headGroup, new THREE.TorusGeometry(0.23, 0.03, 8, 16), metalMat, { y: 0.16, rx: Math.PI / 2 });
      for (let i = 0; i < 8; i += 1) {
        const a = (Math.PI * 2 * i) / 8;
        addMesh(orbitGroup, new THREE.ConeGeometry(0.042, 0.26, 4), glowMat, {
          x: Math.cos(a) * 0.46, y: 1.12 + Math.sin(a) * 0.46, z: -0.26, rz: a - Math.PI / 2,
        });
      }
      addMesh(leftArm, new THREE.TorusGeometry(0.46, 0.038, 8, 18, Math.PI * 1.18), metalMat, {
        y: -0.04, z: 0.28, ry: Math.PI / 2, rz: -Math.PI * 0.58,
      });
      addMesh(rightArm, new THREE.ConeGeometry(0.05, 0.74, 6), glowMat, { y: -0.06, z: 0.34, rx: Math.PI / 2 });
      break;
    }

    case 'nabu': {
      // 納布：書記官金冠＋三塊浮空命運石板＋黃金命運飛針
      addMesh(headGroup, new THREE.CylinderGeometry(0.14, 0.16, 0.22, 6), metalMat, { y: 0.26 });
      for (const dx of [-0.42, 0, 0.42]) {
        addMesh(orbitGroup, new THREE.BoxGeometry(0.2, 0.28, 0.04), dx === 0 ? glowMat : metalMat, {
          x: dx, y: 1.14 + (dx === 0 ? 0.14 : 0), z: -0.28,
        });
      }
      addMesh(rightArm, new THREE.ConeGeometry(0.04, 0.76, 6), glowMat, { y: -0.08, z: 0.34, rx: Math.PI / 2 });
      break;
    }

    case 'ereshkigal': {
      // 埃列什基伽勒：冥界赤冠＋赤紅長槍＋冥門小圓盾
      addMesh(headGroup, new THREE.TorusGeometry(0.23, 0.03, 8, 16), metalMat, { y: 0.15, rx: Math.PI / 2 });
      addMesh(leftArm, new THREE.CylinderGeometry(0.3, 0.3, 0.06, 10), clothMat, { y: -0.14, z: 0.22, rx: Math.PI / 2 });
      addMesh(leftArm, new THREE.TorusGeometry(0.28, 0.025, 6, 16), metalMat, { y: -0.14, z: 0.25 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.036, 0.036, 1.66, 8), darkMat, { y: 0.08, z: 0.22, rx: 0.16 });
      addMesh(rightArm, new THREE.ConeGeometry(0.085, 0.38, 4), glowMat, { y: 0.96, z: 0.36, rx: 0.16 });
      break;
    }

    // === 凱爾特聖林 (8) ===
    case 'dagda': {
      // 達格達：橡葉頭環＋左手豐饒黃金魔釜＋右手巨型雙頭橡木棍
      addMesh(headGroup, new THREE.TorusGeometry(0.23, 0.032, 8, 16), glowMat, { y: 0.14, rx: Math.PI / 2 });
      addMesh(leftArm, new THREE.SphereGeometry(0.22, 10, 8), metalMat, { y: -0.18, z: 0.26, sy: 0.78 });
      addMesh(leftArm, new THREE.TorusGeometry(0.18, 0.03, 8, 14), glowMat, { y: -0.04, z: 0.26, rx: Math.PI / 2 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.085, 0.065, 1.5, 8), clothMat, { y: 0.1, z: 0.22, rx: 0.2 });
      break;
    }

    case 'nuada': {
      // 努阿達：聖林銀王冠＋全銀義臂圓盾＋銀光王者聖劍
      addMesh(headGroup, new THREE.TorusGeometry(0.23, 0.032, 8, 16), whiteMat, { y: 0.15, rx: Math.PI / 2 });
      addMesh(leftArm, new THREE.CylinderGeometry(0.32, 0.32, 0.06, 12), whiteMat, { y: -0.14, z: 0.22, rx: Math.PI / 2 });
      addMesh(leftArm, new THREE.OctahedronGeometry(0.09, 0), glowMat, { y: -0.14, z: 0.28 });
      addMesh(rightArm, new THREE.BoxGeometry(0.11, 1.18, 0.045), glowMat, { y: 0.24, z: 0.26, rx: 0.22 });
      addMesh(rightArm, new THREE.BoxGeometry(0.32, 0.06, 0.08), whiteMat, { y: -0.26, z: 0.14, rx: 0.22 });
      break;
    }

    case 'cu_chulainn': {
      // 庫丘林：獵犬尖刺頭帶＋赤紅倒刺魔槍迦耶伯格
      addMesh(headGroup, new THREE.TorusGeometry(0.22, 0.025, 8, 16), metalMat, { y: 0.12, rx: Math.PI / 2 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.036, 0.036, 1.72, 8), darkMat, { y: 0.08, z: 0.22, rx: 0.16 });
      addMesh(rightArm, new THREE.ConeGeometry(0.085, 0.44, 4), glowMat, { y: 0.98, z: 0.36, rx: 0.16 });
      for (const s of [-1, 1]) {
        addMesh(rightArm, new THREE.ConeGeometry(0.04, 0.2, 4), glowMat, {
          x: s * 0.09, y: 0.74, z: 0.32, rx: 0.16, rz: s * 0.7,
        });
      }
      break;
    }

    case 'scathach': {
      // 斯卡哈：影之國額冠＋雙手赤紅魔槍
      addMesh(headGroup, new THREE.TorusGeometry(0.22, 0.026, 8, 16), metalMat, { y: 0.14, rx: Math.PI / 2 });
      for (const arm of [leftArm, rightArm]) {
        addMesh(arm, new THREE.CylinderGeometry(0.032, 0.032, 1.56, 8), darkMat, { y: 0.04, z: 0.22, rx: 0.2 });
        addMesh(arm, new THREE.ConeGeometry(0.075, 0.36, 4), glowMat, { y: 0.86, z: 0.38, rx: 0.2 });
      }
      break;
    }

    case 'morrigan': {
      // 莫莉甘：黑曜鴉羽冠＋背後展開漆黑冥鴉雙翼＋幽紫鴉首杖
      addMesh(headGroup, new THREE.ConeGeometry(0.07, 0.32, 5), darkMat, { y: 0.3, z: -0.02 });
      for (const s of [-1, 1]) {
        addMesh(torsoGroup, new THREE.ConeGeometry(0.2, 0.84, 5), darkMat, {
          x: s * 0.46, y: 0.96, z: -0.24, rx: 0.26, rz: -s * 0.75,
        });
      }
      addMesh(rightArm, new THREE.CylinderGeometry(0.034, 0.034, 1.52, 8), darkMat, { y: 0.06, z: 0.2, rx: 0.16 });
      addMesh(rightArm, new THREE.OctahedronGeometry(0.13, 0), glowMat, { y: 0.84, z: 0.32 });
      break;
    }

    case 'danu': {
      // 達努（5費）：世界樹雙枝神冠＋翡翠生命樹雙光環＋自然創世球
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.048, 0.42, 5), metalMat, {
          x: s * 0.18, y: 0.32, rz: -s * 0.45,
        });
      }
      addMesh(orbitGroup, new THREE.TorusGeometry(0.58, 0.04, 8, 24), glowMat, { y: 1.15, z: -0.26 });
      addMesh(orbitGroup, new THREE.TorusGeometry(0.42, 0.028, 8, 20), metalMat, { y: 1.15, z: -0.24 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.036, 0.036, 1.56, 8), metalMat, { y: 0.06, z: 0.2, rx: 0.16 });
      addMesh(rightArm, new THREE.SphereGeometry(0.15, 10, 8), glowMat, { y: 0.88, z: 0.34 });
      break;
    }

    case 'brigid': {
      // 布麗吉德：聖焰三瓣冠＋聖焰長弓＋燃燒詩火箭
      for (const dx of [-0.1, 0, 0.1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.045, dx === 0 ? 0.28 : 0.2, 5), glowMat, { x: dx, y: 0.28, z: 0.08 });
      }
      addMesh(leftArm, new THREE.TorusGeometry(0.46, 0.038, 8, 18, Math.PI * 1.18), metalMat, {
        y: -0.04, z: 0.28, ry: Math.PI / 2, rz: -Math.PI * 0.58,
      });
      addMesh(rightArm, new THREE.ConeGeometry(0.05, 0.72, 6), glowMat, { y: -0.06, z: 0.34, rx: Math.PI / 2 });
      break;
    }

    case 'lugh': {
      // 魯格：太陽英雄金冠＋背後 3 支浮空光矛＋光之長槍
      addMesh(headGroup, new THREE.TorusGeometry(0.23, 0.032, 8, 16), metalMat, { y: 0.15, rx: Math.PI / 2 });
      for (const dx of [-0.36, 0, 0.36]) {
        addMesh(orbitGroup, new THREE.ConeGeometry(0.045, 0.54, 4), glowMat, {
          x: dx, y: 1.24 + (dx === 0 ? 0.14 : 0), z: -0.26, rx: Math.PI / 2,
        });
      }
      addMesh(rightArm, new THREE.CylinderGeometry(0.036, 0.036, 1.66, 8), metalMat, { y: 0.08, z: 0.22, rx: 0.16 });
      addMesh(rightArm, new THREE.ConeGeometry(0.09, 0.4, 4), glowMat, { y: 0.96, z: 0.36, rx: 0.16 });
      break;
    }

    // === 瑪雅星曆 (8) ===
    case 'chaac': {
      // 查克：瑪雅雨神羽飾冠＋雷雨石斧＋翡翠暴雨盾
      addMesh(headGroup, new THREE.BoxGeometry(0.32, 0.16, 0.12), glowMat, { y: 0.28 });
      addMesh(leftArm, new THREE.CylinderGeometry(0.32, 0.32, 0.06, 10), clothMat, { y: -0.14, z: 0.22, rx: Math.PI / 2 });
      addMesh(leftArm, new THREE.TorusGeometry(0.3, 0.028, 6, 16), metalMat, { y: -0.14, z: 0.25 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.042, 0.042, 1.38, 8), metalMat, { y: 0.04, z: 0.22, rx: 0.22 });
      addMesh(rightArm, new THREE.BoxGeometry(0.32, 0.26, 0.08), glowMat, { y: 0.68, z: 0.36, rx: 0.22 });
      break;
    }

    case 'ah_puch': {
      // 阿普奇：冥域白骨頭冠＋幽綠骸骨輪＋冥燈權杖
      addMesh(headGroup, new THREE.TorusGeometry(0.22, 0.032, 8, 16), whiteMat, { y: 0.16, rx: Math.PI / 2 });
      addMesh(orbitGroup, new THREE.TorusGeometry(0.48, 0.034, 8, 18), glowMat, { y: 1.1, z: -0.26 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.036, 0.036, 1.5, 8), whiteMat, { y: 0.05, z: 0.2, rx: 0.16 });
      addMesh(rightArm, new THREE.OctahedronGeometry(0.14, 0), glowMat, { y: 0.84, z: 0.32 });
      break;
    }

    case 'camazotz': {
      // 卡馬佐茲：巨型蝠耳＋暗紫蝠翼雙展＋雙血刃爪
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.08, 0.32, 4), darkMat, {
          x: s * 0.16, y: 0.3, rz: -s * 0.28,
        });
        addMesh(torsoGroup, new THREE.ConeGeometry(0.22, 0.82, 4), darkMat, {
          x: s * 0.48, y: 0.96, z: -0.22, rx: 0.24, rz: -s * 0.78,
        });
      }
      for (const arm of [leftArm, rightArm]) {
        addMesh(arm, new THREE.ConeGeometry(0.05, 0.56, 4), glowMat, { y: -0.3, z: 0.24, rx: Math.PI / 2 });
      }
      break;
    }

    case 'kukulkan': {
      // 庫庫爾坎：翡翠羽冠＋旋繞風暴羽蛇環＋雙刃羽龍矛
      for (let i = -2; i <= 2; i += 1) {
        addMesh(headGroup, new THREE.ConeGeometry(0.045, 0.34, 5), i % 2 === 0 ? glowMat : metalMat, {
          x: i * 0.09, y: 0.32, z: -0.04, rz: -i * 0.22,
        });
      }
      addMesh(orbitGroup, new THREE.TorusGeometry(0.52, 0.034, 8, 20), glowMat, { y: 1.08, z: -0.24 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.036, 0.036, 1.64, 8), metalMat, { y: 0.04, z: 0.22, rx: 0.18 });
      addMesh(rightArm, new THREE.ConeGeometry(0.08, 0.34, 4), glowMat, { y: 0.9, z: 0.36, rx: 0.18 });
      addMesh(rightArm, new THREE.ConeGeometry(0.07, 0.28, 4), glowMat, { y: -0.82, z: 0.06, rx: Math.PI + 0.18 });
      break;
    }

    case 'ixchel': {
      // 伊希切爾：彩虹銀月冠＋七彩星環＋月泉法杖
      addMesh(headGroup, new THREE.TorusGeometry(0.16, 0.026, 8, 14, Math.PI * 1.25), glowMat, {
        y: 0.26, z: 0.06, rz: Math.PI * 0.88,
      });
      addMesh(orbitGroup, new THREE.TorusGeometry(0.5, 0.03, 8, 22), glowMat, { y: 1.12, z: -0.26 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.034, 0.034, 1.48, 8), whiteMat, { y: 0.04, z: 0.2, rx: 0.16 });
      addMesh(rightArm, new THREE.SphereGeometry(0.12, 10, 8), glowMat, { y: 0.82, z: 0.32 });
      break;
    }

    case 'quetzalcoatl': {
      // 羽蛇神魁札爾（5費）：五彩長羽王冠＋翠金巨翼＋瑪雅太陽曆盤背輪＋星曆法杖
      for (let i = -3; i <= 3; i += 1) {
        addMesh(headGroup, new THREE.ConeGeometry(0.045, 0.42, 5), i % 2 === 0 ? glowMat : metalMat, {
          x: i * 0.08, y: 0.34, z: -0.04, rz: -i * 0.2,
        });
      }
      for (const s of [-1, 1]) {
        addMesh(torsoGroup, new THREE.ConeGeometry(0.24, 0.92, 5), glowMat, {
          x: s * 0.52, y: 0.98, z: -0.24, rx: 0.25, rz: -s * 0.78,
        });
      }
      addMesh(orbitGroup, new THREE.TorusGeometry(0.58, 0.042, 8, 24), metalMat, { y: 1.16, z: -0.28 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.038, 0.038, 1.58, 8), metalMat, { y: 0.06, z: 0.2, rx: 0.16 });
      addMesh(rightArm, new THREE.OctahedronGeometry(0.15, 0), glowMat, { y: 0.88, z: 0.34 });
      break;
    }

    case 'hunahpu': {
      // 胡納普：雙子翡翠頭帶＋瑪雅長吹箭筒＋翡翠箭囊
      addMesh(headGroup, new THREE.TorusGeometry(0.22, 0.026, 8, 16), glowMat, { y: 0.12, rx: Math.PI / 2 });
      addMesh(torsoGroup, new THREE.CylinderGeometry(0.09, 0.07, 0.48, 8), clothMat, { x: -0.18, y: 0.78, z: -0.24, rz: 0.3 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.032, 0.032, 1.32, 8), metalMat, { y: -0.06, z: 0.44, rx: Math.PI / 2 });
      addMesh(rightArm, new THREE.ConeGeometry(0.045, 0.22, 6), glowMat, { y: -0.06, z: 1.12, rx: Math.PI / 2 });
      break;
    }

    case 'kinich': {
      // 基尼奇：瑪雅太陽火冠＋太陽黃金戰弓＋灼日光箭
      for (let i = -2; i <= 2; i += 1) {
        addMesh(headGroup, new THREE.ConeGeometry(0.045, 0.28, 4), glowMat, { x: i * 0.09, y: 0.28, rz: -i * 0.22 });
      }
      addMesh(leftArm, new THREE.TorusGeometry(0.46, 0.038, 8, 18, Math.PI * 1.18), metalMat, {
        y: -0.04, z: 0.28, ry: Math.PI / 2, rz: -Math.PI * 0.58,
      });
      addMesh(rightArm, new THREE.ConeGeometry(0.05, 0.74, 6), glowMat, { y: -0.06, z: 0.34, rx: Math.PI / 2 });
      break;
    }

    // === 阿瓦隆圓桌 (8) ===
    case 'gawain': {
      // 高文：烈日騎士盔＋太陽紋大盾＋輪轉勝利聖劍
      addMesh(headGroup, new THREE.CylinderGeometry(0.23, 0.24, 0.18, 10), whiteMat, { y: 0.18 });
      addMesh(headGroup, new THREE.ConeGeometry(0.06, 0.26, 4), glowMat, { y: 0.34 });
      addMesh(leftArm, new THREE.CylinderGeometry(0.34, 0.34, 0.06, 12), metalMat, { y: -0.14, z: 0.22, rx: Math.PI / 2 });
      addMesh(leftArm, new THREE.SphereGeometry(0.09, 8, 8), glowMat, { y: -0.14, z: 0.27 });
      addMesh(rightArm, new THREE.BoxGeometry(0.11, 1.16, 0.045), glowMat, { y: 0.24, z: 0.26, rx: 0.22 });
      addMesh(rightArm, new THREE.BoxGeometry(0.32, 0.06, 0.08), metalMat, { y: -0.26, z: 0.14, rx: 0.22 });
      break;
    }

    case 'lady_lake': {
      // 湖中仙女：水晶水波冠＋背後霧湖雙水環＋水鏡神杖
      addMesh(headGroup, new THREE.TorusGeometry(0.22, 0.026, 8, 16), glowMat, { y: 0.16, rx: Math.PI / 2 });
      addMesh(orbitGroup, new THREE.TorusGeometry(0.52, 0.032, 8, 22), glowMat, { y: 1.12, z: -0.26 });
      addMesh(orbitGroup, new THREE.TorusGeometry(0.36, 0.024, 8, 18), whiteMat, { y: 1.12, z: -0.24 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.034, 0.034, 1.5, 8), whiteMat, { y: 0.04, z: 0.2, rx: 0.16 });
      addMesh(rightArm, new THREE.TorusGeometry(0.14, 0.026, 8, 16), glowMat, { y: 0.84, z: 0.32 });
      break;
    }

    case 'lancelot': {
      // 蘭斯洛特：銀白羽盔＋無毀湖光雙長劍
      addMesh(headGroup, new THREE.CylinderGeometry(0.22, 0.24, 0.18, 10), whiteMat, { y: 0.18 });
      addMesh(headGroup, new THREE.ConeGeometry(0.055, 0.34, 5), clothMat, { y: 0.34, z: -0.06, rx: -0.35 });
      for (const arm of [leftArm, rightArm]) {
        addMesh(arm, new THREE.BoxGeometry(0.095, 1.14, 0.04), glowMat, { y: 0.22, z: 0.26, rx: 0.24 });
        addMesh(arm, new THREE.BoxGeometry(0.28, 0.055, 0.07), whiteMat, { y: -0.28, z: 0.14, rx: 0.24 });
      }
      break;
    }

    case 'king_arthur': {
      // 亞瑟王（5費）：黃金王者尖冠＋背後圓桌十二星輝光輪＋超長誓約勝利聖劍（Excalibur）
      addMesh(headGroup, new THREE.TorusGeometry(0.23, 0.034, 8, 18), metalMat, { y: 0.16, rx: Math.PI / 2 });
      for (let i = 0; i < 5; i += 1) {
        const a = (Math.PI * 2 * i) / 5;
        addMesh(headGroup, new THREE.ConeGeometry(0.042, 0.18, 4), metalMat, {
          x: Math.cos(a) * 0.2, y: 0.26, z: Math.sin(a) * 0.2,
        });
      }
      addMesh(orbitGroup, new THREE.TorusGeometry(0.58, 0.04, 8, 24), glowMat, { y: 1.16, z: -0.28 });
      addMesh(rightArm, new THREE.BoxGeometry(0.13, 1.46, 0.055), glowMat, { y: 0.38, z: 0.28, rx: 0.22 });
      addMesh(rightArm, new THREE.BoxGeometry(0.42, 0.075, 0.095), metalMat, { y: -0.26, z: 0.14, rx: 0.22 });
      break;
    }

    case 'morgan_le_fay': {
      // 摩根勒菲：暗紫尖角魔女冠＋三枚浮空幻魅水晶＋暗月法杖
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.055, 0.34, 5), darkMat, {
          x: s * 0.16, y: 0.3, rz: -s * 0.32,
        });
      }
      for (const dx of [-0.38, 0, 0.38]) {
        addMesh(orbitGroup, new THREE.OctahedronGeometry(0.1, 0), glowMat, {
          x: dx, y: 1.18 + (dx === 0 ? 0.16 : 0), z: -0.26,
        });
      }
      addMesh(rightArm, new THREE.CylinderGeometry(0.034, 0.034, 1.54, 8), darkMat, { y: 0.06, z: 0.2, rx: 0.16 });
      addMesh(rightArm, new THREE.TorusGeometry(0.14, 0.026, 8, 14, Math.PI * 1.35), glowMat, { y: 0.86, z: 0.32 });
      break;
    }

    case 'merlin': {
      // 梅林：星辰尖頂大法師帽＋永恆星界魔法陣雙環＋星穹長杖
      addMesh(headGroup, new THREE.CylinderGeometry(0.36, 0.36, 0.035, 16), clothMat, { y: 0.16 });
      addMesh(headGroup, new THREE.ConeGeometry(0.22, 0.56, 12), clothMat, { y: 0.44, z: -0.04, rx: -0.18 });
      addMesh(orbitGroup, new THREE.TorusGeometry(0.54, 0.032, 8, 24), glowMat, { y: 1.12, z: -0.26 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.036, 0.036, 1.62, 8), metalMat, { y: 0.08, z: 0.2, rx: 0.14 });
      addMesh(rightArm, new THREE.OctahedronGeometry(0.14, 0), glowMat, { y: 0.92, z: 0.32 });
      break;
    }

    case 'tristan': {
      // 崔斯坦：翡翠額飾＋豎琴造型光弓＋悲歌光矢
      addMesh(headGroup, new THREE.TorusGeometry(0.22, 0.024, 8, 16), metalMat, { y: 0.12, rx: Math.PI / 2 });
      addMesh(leftArm, new THREE.TorusGeometry(0.42, 0.036, 8, 16, Math.PI * 1.35), metalMat, {
        y: -0.04, z: 0.28, ry: Math.PI / 2, rz: -Math.PI * 0.65,
      });
      addMesh(leftArm, new THREE.CylinderGeometry(0.015, 0.015, 0.62, 6), glowMat, { y: -0.04, z: 0.18 });
      addMesh(rightArm, new THREE.ConeGeometry(0.045, 0.72, 6), glowMat, { y: -0.06, z: 0.34, rx: Math.PI / 2 });
      break;
    }

    case 'mordred': {
      // 莫德雷德：叛逆雙角黑紅戰盔＋背後血紅電弧環＋赤紅閃電重劍
      addMesh(headGroup, new THREE.CylinderGeometry(0.23, 0.24, 0.18, 10), darkMat, { y: 0.18 });
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.06, 0.36, 5), glowMat, {
          x: s * 0.18, y: 0.32, rz: -s * 0.42,
        });
      }
      addMesh(orbitGroup, new THREE.TorusGeometry(0.48, 0.034, 8, 18), glowMat, { y: 1.08, z: -0.26 });
      addMesh(rightArm, new THREE.BoxGeometry(0.13, 1.24, 0.05), glowMat, { y: 0.28, z: 0.26, rx: 0.24 });
      addMesh(rightArm, new THREE.BoxGeometry(0.36, 0.07, 0.09), darkMat, { y: -0.26, z: 0.14, rx: 0.24 });
      break;
    }

    // === 斯拉夫寒冬 (8) ===
    case 'veles': {
      // 韋萊斯：密林熊角頭冠＋厚重木紋巨盾＋雙叉德魯伊戰矛
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.065, 0.34, 6), metalMat, {
          x: s * 0.18, y: 0.28, rz: -s * 0.5,
        });
      }
      addMesh(leftArm, new THREE.CylinderGeometry(0.34, 0.34, 0.08, 10), clothMat, { y: -0.14, z: 0.22, rx: Math.PI / 2 });
      addMesh(leftArm, new THREE.TorusGeometry(0.32, 0.03, 6, 14), metalMat, { y: -0.14, z: 0.26 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.038, 0.038, 1.56, 8), clothMat, { y: 0.06, z: 0.22, rx: 0.16 });
      addMesh(rightArm, new THREE.ConeGeometry(0.08, 0.36, 4), glowMat, { y: 0.88, z: 0.34, rx: 0.16 });
      break;
    }

    case 'belobog': {
      // 貝洛伯格：聖光白日頭環＋白晝雙光輪＋聖光權杖＋圓光盾
      addMesh(headGroup, new THREE.TorusGeometry(0.23, 0.03, 8, 18), glowMat, { y: 0.16, rx: Math.PI / 2 });
      addMesh(orbitGroup, new THREE.TorusGeometry(0.54, 0.034, 8, 24), glowMat, { y: 1.14, z: -0.26 });
      addMesh(leftArm, new THREE.CylinderGeometry(0.3, 0.3, 0.05, 14), whiteMat, { y: -0.14, z: 0.22, rx: Math.PI / 2 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.036, 0.036, 1.5, 8), metalMat, { y: 0.04, z: 0.2, rx: 0.16 });
      addMesh(rightArm, new THREE.SphereGeometry(0.13, 10, 8), glowMat, { y: 0.84, z: 0.32 });
      break;
    }

    case 'svarog': {
      // 斯瓦羅格：鐵匠火焰額冠＋天火雙頭鍛造巨錘＋火星光環
      addMesh(headGroup, new THREE.TorusGeometry(0.22, 0.03, 8, 16), metalMat, { y: 0.14, rx: Math.PI / 2 });
      addMesh(orbitGroup, new THREE.TorusGeometry(0.46, 0.032, 8, 18), glowMat, { y: 1.06, z: -0.24 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.042, 0.042, 1.24, 8), darkMat, { y: -0.04, z: 0.22, rx: 0.24 });
      addMesh(rightArm, new THREE.BoxGeometry(0.44, 0.24, 0.24), metalMat, { y: 0.56, z: 0.36, rx: 0.24 });
      addMesh(rightArm, new THREE.BoxGeometry(0.48, 0.1, 0.1), glowMat, { y: 0.56, z: 0.36, rx: 0.24 });
      break;
    }

    case 'perun': {
      // 佩倫（5費）：極地雷神雙翼戰盔＋背後雷霆雙環＋超巨型雙刃雷霆戰斧
      addMesh(headGroup, new THREE.CylinderGeometry(0.23, 0.25, 0.2, 10), metalMat, { y: 0.18 });
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.06, 0.36, 5), glowMat, {
          x: s * 0.22, y: 0.28, rz: -s * 0.58,
        });
      }
      addMesh(orbitGroup, new THREE.TorusGeometry(0.58, 0.04, 8, 24), glowMat, { y: 1.16, z: -0.28 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.044, 0.044, 1.62, 8), metalMat, { y: 0.08, z: 0.24, rx: 0.2 });
      for (const s of [-1, 1]) {
        addMesh(rightArm, new THREE.ConeGeometry(0.18, 0.42, 4), glowMat, {
          x: s * 0.22, y: 0.74, z: 0.38, rx: 0.2, rz: -s * Math.PI / 2,
        });
      }
      break;
    }

    case 'morana': {
      // 莫拉娜：永冬冰晶王冠＋六芒冰霜雪花陣＋冰晶長法杖
      for (let i = -2; i <= 2; i += 1) {
        addMesh(headGroup, new THREE.ConeGeometry(0.042, i === 0 ? 0.28 : 0.2, 4), glowMat, {
          x: i * 0.08, y: 0.26, z: 0.06,
        });
      }
      for (let i = 0; i < 6; i += 1) {
        const a = (Math.PI * 2 * i) / 6;
        addMesh(orbitGroup, new THREE.ConeGeometry(0.045, 0.28, 4), glowMat, {
          x: Math.cos(a) * 0.46, y: 1.12 + Math.sin(a) * 0.46, z: -0.26, rz: a - Math.PI / 2,
        });
      }
      addMesh(rightArm, new THREE.CylinderGeometry(0.032, 0.032, 1.54, 8), whiteMat, { y: 0.06, z: 0.2, rx: 0.16 });
      addMesh(rightArm, new THREE.OctahedronGeometry(0.14, 0), glowMat, { y: 0.86, z: 0.32 });
      break;
    }

    case 'chernobog': {
      // 切爾諾伯格：暗夜雙黑龍角＋吞噬暗影漩渦環＋暗夜鐮刀法杖
      for (const s of [-1, 1]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.068, 0.4, 6), darkMat, {
          x: s * 0.18, y: 0.3, rz: -s * 0.45,
        });
      }
      addMesh(orbitGroup, new THREE.TorusGeometry(0.52, 0.038, 8, 20), glowMat, { y: 1.12, z: -0.26 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.038, 0.038, 1.58, 8), darkMat, { y: 0.06, z: 0.22, rx: 0.18 });
      addMesh(rightArm, new THREE.TorusGeometry(0.26, 0.044, 6, 12, Math.PI * 0.95), glowMat, {
        y: 0.8, z: 0.36, ry: Math.PI / 2,
      });
      break;
    }

    case 'baba_yaga': {
      // 芭芭雅嘎：森林女巫尖帽＋左手浮空秘藥魔臼＋右手魔杵杖
      addMesh(headGroup, new THREE.CylinderGeometry(0.36, 0.36, 0.035, 14), darkMat, { y: 0.16 });
      addMesh(headGroup, new THREE.ConeGeometry(0.22, 0.54, 10), clothMat, { y: 0.42, z: -0.04, rx: -0.2 });
      addMesh(leftArm, new THREE.CylinderGeometry(0.18, 0.14, 0.24, 10), clothMat, { y: -0.16, z: 0.26 });
      addMesh(leftArm, new THREE.SphereGeometry(0.12, 8, 8), glowMat, { y: -0.02, z: 0.26 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.038, 0.05, 1.46, 8), metalMat, { y: 0.04, z: 0.22, rx: 0.18 });
      addMesh(rightArm, new THREE.OctahedronGeometry(0.12, 0), glowMat, { y: 0.8, z: 0.34 });
      break;
    }

    case 'firebird_zhar': {
      // 火鳥札爾：烈焰鳳冠＋展開巨大熾羽火鳳雙翼＋熾羽火弓與流星箭
      for (const dx of [-0.08, 0, 0.08]) {
        addMesh(headGroup, new THREE.ConeGeometry(0.045, dx === 0 ? 0.34 : 0.24, 5), glowMat, { x: dx, y: 0.3, z: 0.04 });
      }
      for (const s of [-1, 1]) {
        addMesh(torsoGroup, new THREE.ConeGeometry(0.24, 0.94, 5), glowMat, {
          x: s * 0.52, y: 0.98, z: -0.24, rx: 0.26, rz: -s * 0.8,
        });
      }
      addMesh(leftArm, new THREE.TorusGeometry(0.46, 0.038, 8, 18, Math.PI * 1.18), glowMat, {
        y: -0.04, z: 0.28, ry: Math.PI / 2, rz: -Math.PI * 0.58,
      });
      addMesh(rightArm, new THREE.ConeGeometry(0.05, 0.76, 6), glowMat, { y: -0.06, z: 0.34, rx: Math.PI / 2 });
      break;
    }

    default: {
      // 安全降級模板（全 80 位英雄皆已實作專屬外型）
      addMesh(headGroup, new THREE.TorusGeometry(0.22, 0.026, 8, 16), metalMat, { y: 0.14, rx: Math.PI / 2 });
      addMesh(orbitGroup, new THREE.TorusGeometry(0.46, 0.028, 8, 20), glowMat, { y: 1.08, z: -0.24 });
      addMesh(rightArm, new THREE.CylinderGeometry(0.036, 0.036, 1.48, 8), metalMat, { y: 0.02, z: 0.2, rx: 0.2 });
      addMesh(rightArm, new THREE.OctahedronGeometry(0.12, 0), glowMat, { y: 0.78, z: 0.34 });
      break;
    }
  }
}

export function createHeroMesh({ heroId, pantheon, star = 1, side = 'player', isBossUnit = false, ascended = false }) {
  const style = HERO_STYLE[heroId] ?? HERO_STYLE.zeus;
  const group = new THREE.Group();

  // 共用精選材質集（PBR 金屬光澤＋發光符文）
  const mats = {
    armorMat: makeMat(style.armor, { metalness: 0.42, roughness: 0.36 }),
    clothMat: makeMat(style.cloth, { metalness: 0.12, roughness: 0.68 }),
    metalMat: makeMat(style.metal, { metalness: 0.85, roughness: 0.22 }),
    glowMat:  makeMat(style.glow,  { emissive: style.glow, emissiveIntensity: 1.35, roughness: 0.2 }),
    skinMat:  makeMat(style.skin,  { roughness: 0.62, metalness: 0.05 }),
    capeMat:  makeMat(style.cape,  { roughness: 0.72, metalness: 0.1 }),
    darkMat:  makeMat(0x18181b,    { roughness: 0.55, metalness: 0.35 }),
    whiteMat: makeMat(0xf8fafc,    { roughness: 0.45, metalness: 0.15 }),
  };

  // === 1. 雙層神殿八角底座＋陣營光環 ===
  const baseColor = isBossUnit ? 0xf59e0b : (side === 'player' ? 0x22c55e : 0xef4444);
  const plinthMat = makeMat(0x141c2f, { metalness: 0.45, roughness: 0.4 });
  const rimMat = makeMat(baseColor, { emissive: baseColor, emissiveIntensity: isBossUnit ? 0.9 : 0.45, roughness: 0.3 });

  addMesh(group, new THREE.CylinderGeometry(0.46, 0.54, 0.11, 8), plinthMat, { y: 0.055, castShadow: false });
  addMesh(group, new THREE.TorusGeometry(0.51, 0.032, 8, 24), rimMat, { y: 0.1, rx: Math.PI / 2, castShadow: false });

  // 星級／首領環繞光晶容器
  const orbitGroup = new THREE.Group();
  group.add(orbitGroup);

  if (star >= 2 || isBossUnit) {
    const auraColor = isBossUnit ? 0xff4500 : (STAR_AURA_COLOR[star] ?? 0xfacc15);
    const auraMat = makeMat(auraColor, { emissive: auraColor, emissiveIntensity: 1.3 });
    addMesh(group, new THREE.TorusGeometry(0.6, isBossUnit || star === 3 ? 0.042 : 0.026, 8, 24), auraMat, {
      y: 0.12, rx: Math.PI / 2, castShadow: false,
    });

    const shardCount = isBossUnit ? 4 : star;
    for (let i = 0; i < shardCount; i += 1) {
      const a = (Math.PI * 2 * i) / shardCount;
      addMesh(orbitGroup, new THREE.OctahedronGeometry(0.075, 0), auraMat, {
        x: Math.cos(a) * 0.62,
        y: 0.35,
        z: Math.sin(a) * 0.62,
        castShadow: false,
      });
    }
  }

  // === 2. 可動身體主骨架（Wave B：LatheGeometry 流線精雕胸甲＋層疊護甲＋曲面包披風）===
  const bodyRoot = new THREE.Group();
  bodyRoot.name = 'bodyRoot';
  group.add(bodyRoot);

  // 雙腿、護膝與金屬戰靴（10 邊平滑柱體＋立體護脛）
  for (const s of [-1, 1]) {
    addMesh(bodyRoot, new THREE.CylinderGeometry(0.072, 0.082, 0.34, 10), mats.darkMat, { x: s * 0.13, y: 0.27 });
    addMesh(bodyRoot, new THREE.SphereGeometry(0.068, 10, 8), mats.metalMat, { x: s * 0.13, y: 0.32, z: 0.045, sy: 0.85 });
    addMesh(bodyRoot, new THREE.CylinderGeometry(0.076, 0.088, 0.14, 10), mats.armorMat, { x: s * 0.13, y: 0.19 });
    addMesh(bodyRoot, new THREE.BoxGeometry(0.135, 0.095, 0.2), mats.metalMat, { x: s * 0.13, y: 0.125, z: 0.035 });
  }

  // 胸甲、腰帶與戰裙
  const torsoGroup = new THREE.Group();
  bodyRoot.add(torsoGroup);

  // 雙層流線戰裙／下擺（14 邊平滑輪廓＋金邊鑲條）
  addMesh(torsoGroup, new THREE.CylinderGeometry(0.23, 0.35, 0.25, 14), mats.clothMat, { y: 0.45 });
  addMesh(torsoGroup, new THREE.TorusGeometry(0.335, 0.018, 8, 20), mats.metalMat, { y: 0.335, rx: Math.PI / 2 });
  // 金屬雕花腰帶＋中央發光寶石扣
  addMesh(torsoGroup, new THREE.CylinderGeometry(0.245, 0.245, 0.085, 14), mats.metalMat, { y: 0.56 });
  addMesh(torsoGroup, new THREE.OctahedronGeometry(0.072, 0), mats.glowMat, { y: 0.56, z: 0.245 });
  // LatheGeometry 流線雕刻胸甲（收腰＋挺拔胸膛＋領口倒角，告別 6 邊形低模柱）
  const cuirassPts = [
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.22, 0.08),
    new THREE.Vector2(0.285, 0.24),
    new THREE.Vector2(0.305, 0.36),
    new THREE.Vector2(0.24, 0.43),
    new THREE.Vector2(0.16, 0.45),
  ];
  addMesh(torsoGroup, new THREE.LatheGeometry(cuirassPts, 14), mats.armorMat, { y: 0.57 });
  // 護頸金領＋胸口神紋寶石核心
  addMesh(torsoGroup, new THREE.TorusGeometry(0.19, 0.026, 8, 18), mats.metalMat, { y: 1.0, rx: Math.PI / 2 });
  addMesh(torsoGroup, new THREE.OctahedronGeometry(0.088, 0), mats.glowMat, { y: 0.83, z: 0.275 });
  addMesh(torsoGroup, new THREE.TorusGeometry(0.115, 0.016, 6, 16), mats.metalMat, { y: 0.83, z: 0.265 });

  // 獨立樞軸「弧形曲面包披風」（支援待機微風與衝鋒／開大動態飄動，徹底取代木板方塊披風）
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 0.96, -0.18);
  torsoGroup.add(capePivot);
  const capeMat = mats.capeMat.clone();
  capeMat.side = THREE.DoubleSide;
  const curvedCapeGeo = new THREE.CylinderGeometry(0.24, 0.44, 0.72, 14, 1, true, Math.PI * 0.76, Math.PI * 0.48);
  addMesh(capePivot, curvedCapeGeo, capeMat, { y: -0.35, z: -0.02, rx: 0.16 });
  addMesh(capePivot, new THREE.TorusGeometry(0.24, 0.028, 8, 14, Math.PI * 0.6), mats.metalMat, {
    y: -0.01, z: -0.02, rx: Math.PI / 2, rz: Math.PI * 0.7,
  });

  // === 3. 獨立關節左右手臂＋雙層金屬肩甲＋護腕 ===
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.35, 0.92, 0);
  bodyRoot.add(leftArm);
  addMesh(leftArm, new THREE.SphereGeometry(0.155, 12, 10), mats.metalMat, { y: 0.04, sx: 1.2, sy: 0.82 });
  addMesh(leftArm, new THREE.TorusGeometry(0.14, 0.022, 8, 16), mats.glowMat, { y: 0.02, rx: Math.PI / 2 });
  addMesh(leftArm, new THREE.CylinderGeometry(0.068, 0.056, 0.36, 10), mats.armorMat, { y: -0.18 });
  addMesh(leftArm, new THREE.CylinderGeometry(0.074, 0.066, 0.12, 10), mats.metalMat, { y: -0.27 });
  addMesh(leftArm, new THREE.SphereGeometry(0.066, 10, 8), mats.skinMat, { y: -0.37 });

  const rightArm = new THREE.Group();
  rightArm.position.set(0.35, 0.92, 0);
  bodyRoot.add(rightArm);
  addMesh(rightArm, new THREE.SphereGeometry(0.155, 12, 10), mats.metalMat, { y: 0.04, sx: 1.2, sy: 0.82 });
  addMesh(rightArm, new THREE.TorusGeometry(0.14, 0.022, 8, 16), mats.glowMat, { y: 0.02, rx: Math.PI / 2 });
  addMesh(rightArm, new THREE.CylinderGeometry(0.068, 0.056, 0.36, 10), mats.armorMat, { y: -0.18 });
  addMesh(rightArm, new THREE.CylinderGeometry(0.074, 0.066, 0.12, 10), mats.metalMat, { y: -0.27 });
  addMesh(rightArm, new THREE.SphereGeometry(0.066, 10, 8), mats.skinMat, { y: -0.37 });

  // === 4. 2.5 頭身 Q 版大頭（手繪表情貼圖＋卡通描邊）===
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.24, 0);
  bodyRoot.add(headGroup);

  const faceTex = getChibiFaceTexture(heroId, style);
  const headMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.52,
    metalness: 0.04,
  });
  // SphereGeometry 預設正面在 +X，繞 Y 旋轉 -PI/2 使手繪五官朝向 +Z（面向敵人）
  addMesh(headGroup, new THREE.SphereGeometry(0.28, 16, 14), headMat, { ry: -Math.PI / 2, sy: 1.02 });

  // === 5. 套用 16 位神話英雄專屬頭冠、神兵與光輪 ===
  decorateHeroIdentity({ heroId, headGroup, torsoGroup, leftArm, rightArm, orbitGroup, mats });

  // === 6. 卡通黑邊外輪廓（Inverted-Hull Toon Outline，大幅提升手機／等角視角辨識度）===
  const outlineMat = new THREE.MeshBasicMaterial({
    color: 0x0b1020,
    side: THREE.BackSide,
  });
  const outlineTargets = [];
  bodyRoot.traverse((child) => {
    if (child.isMesh && child.geometry) {
      outlineTargets.push(child);
    }
  });
  for (const src of outlineTargets) {
    const outline = new THREE.Mesh(src.geometry, outlineMat);
    outline.scale.setScalar(1.038);
    outline.castShadow = false;
    src.add(outline);
  }

  // 記錄各材質初始發光狀態，供受擊閃白後精準還原
  const flashTargets = [];
  bodyRoot.traverse((child) => {
    if (child.isMesh && child.material && child.material.emissive) {
      flashTargets.push({
        mat: child.material,
        origHex: child.material.emissive.getHex(),
        origIntensity: child.material.emissiveIntensity,
      });
    }
  });

  if (ascended) {
    // 神格飛升創世金光環（永久尊榮識別）
    const ascMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    addMesh(orbitGroup, new THREE.TorusGeometry(0.66, 0.048, 10, 28), ascMat, { y: 0.18, rx: Math.PI / 2 });
    addMesh(orbitGroup, new THREE.TorusGeometry(0.38, 0.032, 8, 24), ascMat, { y: 1.66, rx: Math.PI / 2 });
  }

  const scale = (STAR_SCALE[star] ?? 0.76) * (isBossUnit ? 1.36 : 1.0) * (ascended ? 1.12 : 1.0);
  // 腳底柔和接觸陰影貼片（精準收斂至 1.12，配合 8×7 棋盤格距 1.35 確保 10v10 零重疊）
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.82,
  });
  const shadowDisc = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.12), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.032;
  group.add(shadowDisc);

  group.scale.setScalar(scale);
  group.userData = {
    bodyRoot,
    leftArm,
    rightArm,
    capePivot,
    orbitGroup,
    flashTargets,
    baseScale: scale,
    animPhase: Math.random() * Math.PI * 2,
  };

  group.rotation.y = side === 'player' ? Math.PI : 0;
  return group;
}

export function setHeroHitFlash(group, active) {
  const targets = group?.userData?.flashTargets;
  if (!targets) return;
  for (const t of targets) {
    if (active) {
      t.mat.emissive.setHex(0xffffff);
      t.mat.emissiveIntensity = 0.95;
    } else {
      t.mat.emissive.setHex(t.origHex);
      t.mat.emissiveIntensity = t.origIntensity;
    }
  }
}

export function disposeHeroMesh(group) {
  if (!group) return;
  group.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
}
