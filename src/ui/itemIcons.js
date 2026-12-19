/**
 * 原創神話神材與神器向量 SVG 圖騰庫（全 5 種基礎神材＋15 件高級神器，徹底取代系統 Emoji）
 */

const ITEM_ICON_DEFS = Object.freeze({
  // === 5 種基礎神材 ===
  thunder_crystal: { color: '#38bdf8', bg: '#0c2742', path: 'M13 2L5 14h6l-2 8 10-12h-6l2-8z' },
  divine_iron:     { color: '#cbd5e1', bg: '#1e293b', path: 'M4 15l5-9h6l5 9-3 5H7l-3-5zm5-5l-2 4h10l-2-4H9z' },
  spirit_jade:     { color: '#34d399', bg: '#0b2e26', path: 'M12 2l7 6-3 14H8L5 8l7-6zm0 4.2L8.8 9l1.8 9h2.8l1.8-9L12 6.2z' },
  sacred_feather:  { color: '#fde047', bg: '#3b2b0a', path: 'M19 3c-5 0-9.5 2.5-12 7-1.5 2.7-2 5.5-2 9l2-2c1.5-2 4-3.2 7-4 3.2-1 5-3.8 5-10zM6 19l8-8' },
  mythic_seal:     { color: '#facc15', bg: '#3f2608', path: 'M12 2l2.4 5.2L20 8l-4 4 1 5.6L12 15l-5 2.6 1-5.6-4-4 5.6-.8L12 2z' },

  // === 10 件核心神話神器 ===
  golden_cudgel:    { color: '#facc15', bg: '#422006', path: 'M18 3l3 3-13 13-3-3L18 3zm-2.5 2.5l3 3m-9 9l3 3' },
  mjolnir_hammer:   { color: '#7dd3fc', bg: '#122b45', path: 'M5 4h14v7H5V4zm5 7h4v10h-4V11z' },
  aegis_shield:     { color: '#fbbf24', bg: '#2e2208', path: 'M12 2l8 3v6c0 5.2-3.4 9.2-8 11-4.6-1.8-8-5.8-8-11V5l8-3zm0 4v11' },
  eye_of_horus:     { color: '#fb923c', bg: '#3b1c0a', path: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zm10-3a3 3 0 100 6 3 3 0 000-6z' },
  solar_scepter:    { color: '#fde047', bg: '#3b2506', path: 'M12 3a4 4 0 100 8 4 4 0 000-8zm0 8v10M8 14h8' },
  titan_greatsword: { color: '#f87171', bg: '#3b1116', path: 'M12 2l3 5-1.5 9h-3L9 7l3-5zm-5 14h10v2H7v-2zm3.5 2h3v4h-3v-4z' },
  immortal_chalice: { color: '#4ade80', bg: '#0c2d1d', path: 'M6 4h12v5a6 6 0 01-12 0V4zm4 11h4v4h3v2H7v-2h3v-4z' },
  zephyr_wings:     { color: '#67e8f9', bg: '#0d2d38', path: 'M3 7c4 0 7 2 9 5 2-3 5-5 9-5-1 5-4 9-9 11-5-2-8-6-9-11z' },
  lotus_lamp:       { color: '#f472b6', bg: '#3b1029', path: 'M12 3c2 3 3 5.5 3 8a3 3 0 11-6 0c0-2.5 1-5 3-8zm-7 11c2.5 0 4.5 1 7 3 2.5-2 4.5-3 7-3-1 4-4 6-7 6s-6-2-7-6z' },
  phoenix_cloak:    { color: '#fb7185', bg: '#3f111c', path: 'M12 3l5 3 2 14-7-3-7 3 2-14 5-3zm0 4v7' },

  // === 4 枚轉職紋章＋諸神王冠 ===
  emblem_guardian:  { color: '#60a5fa', bg: '#13274a', path: 'M12 2l7 3v6c0 4.6-3 8.2-7 10-4-1.8-7-5.4-7-10V5l7-3z' },
  emblem_vanguard:  { color: '#f87171', bg: '#451219', path: 'M5 19L19 5M14 5h5v5M5 5l14 14' },
  emblem_oracle:    { color: '#c084fc', bg: '#2c1345', path: 'M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6L12 2z' },
  emblem_marksman:  { color: '#34d399', bg: '#0c2e22', path: 'M4 20l16-16M13 4h7v7M7 11a6 6 0 016 6' },
  pantheon_crown:   { color: '#facc15', bg: '#422806', path: 'M3 17l2-9 5 4 2-6 2 6 5-4 2 9H3zm1 2h16v2H4v-2z' },

  // === 20 款高級神話聖遺物（Mythic Artifacts）===
  excalibur_blade:   { color: '#fef08a', bg: '#3b2606', path: 'M12 2l2.5 5L13 15h-2L9.5 7 12 2zm-5 13h10v2H7v-2zm4 2h2v5h-2v-5z' },
  pandora_box:       { color: '#c084fc', bg: '#2e1045', path: 'M4 9h16v11H4V9zm-1-3h18v3H3V6zm9 5v6m-3-3h6' },
  yata_mirror:       { color: '#fde047', bg: '#382a08', path: 'M12 3l6.5 3.5V17.5L12 21l-6.5-3.5V6.5L12 3zm0 4a5 5 0 100 10 5 5 0 000-10z' },
  gungnir_lance:     { color: '#60a5fa', bg: '#102447', path: 'M4 20L18 6m0 0l2-4-4 2m2 2l-4-1 1 4' },
  ankh_eternity:     { color: '#34d399', bg: '#0a2e22', path: 'M12 3a3.5 3.5 0 100 7 3.5 3.5 0 000-7zm0 7v11m-5-7h10' },
  kusanagi_edge:     { color: '#38bdf8', bg: '#0c2742', path: 'M19 3c-2 5-6 10-12 15l-2 3 3-2c5-6 10-10 11-16zM8 14l2 2' },
  hermes_sandals:    { color: '#fbbf24', bg: '#38240a', path: 'M4 17h14l2-4-4-2-2-5-4 4-4 2-2 5zm10-11l5-2m-4 4l5-1' },
  gorgon_bulwark:    { color: '#a3e635', bg: '#1e2e0b', path: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5l8-3zm-3 8h6m-3-2v5' },
  tiamat_scale:      { color: '#f472b6', bg: '#381028', path: 'M12 3l7 5-2 9-5 4-5-4-2-9 7-5zm-4 7l4 3 4-3' },
  apollo_lyre:       { color: '#facc15', bg: '#3b2406', path: 'M6 5c0 9 2 14 6 14s6-5 6-14M9 6v11m3-11v12m3-11v11M5 19h14' },
  uruk_signet:       { color: '#fb923c', bg: '#3d1d08', path: 'M12 2l8 5v10l-8 5-8-5V7l8-5zm0 5l4 5-4 5-4-5 4-5z' },
  eclipse_astrolabe: { color: '#818cf8', bg: '#191a45', path: 'M12 3a9 9 0 100 18 9 9 0 000-18zm0 3a6 6 0 100 12 6 6 0 000-12zm-9 6h18' },
  druid_oakstaff:    { color: '#4ade80', bg: '#0b2e1b', path: 'M12 21V8m0 0c0-3 2-5 5-5-1 3-2 5-5 5zm0 0c0-3-2-5-5-5 1 3 2 5 5 5z' },
  valkyrie_pinions:  { color: '#93c5fd', bg: '#122645', path: 'M3 6c5 1 8 4 9 8 1-4 4-7 9-8-1 6-4 10-9 13-5-3-8-7-9-13z' },
  styx_lantern:      { color: '#2dd4bf', bg: '#0a2b2d', path: 'M8 7h8l1 10H7L8 7zm1-3h6m-3 3v10m-5 3h10' },
  frost_giant_axe:   { color: '#67e8f9', bg: '#0d2b38', path: 'M12 3v18m0-15c4 0 7 2 7 5s-3 5-7 5c-4 0-7-2-7-5s3-5 7-5z' },
  avalon_grail:      { color: '#fde047', bg: '#3b2908', path: 'M5 4h14v5a7 7 0 01-14 0V4zm4 12h6v3H9v-3zm-2 3h10v2H7v-2z' },
  solar_barque_sail: { color: '#fbbf24', bg: '#3d2206', path: 'M5 17c3 2 11 2 14 0l2-2H3l2 2zm7-2V4l7 9h-7z' },
  yggdrasil_bough:   { color: '#86efac', bg: '#0c2d1a', path: 'M12 21V9m0 6l-5-4m5 2l5-4m-5-1l-3-5m3 5l3-5' },
  primordial_core:   { color: '#facc15', bg: '#2c1242', path: 'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7zm0 7a3 3 0 100 6 3 3 0 000-6z' },
});

export function renderItemIcon(itemId, sizeClass = 'relic-svg-ico') {
  const def = ITEM_ICON_DEFS[itemId];
  if (!def) {
    return `<svg class="${sizeClass}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="#facc15"/></svg>`;
  }
  return `<svg class="${sizeClass}" viewBox="0 0 24 24" aria-hidden="true" style="--ico-col:${def.color};--ico-bg:${def.bg}"><rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="var(--ico-bg)" stroke="var(--ico-col)" stroke-width="1.4"/><path d="${def.path}" fill="none" stroke="var(--ico-col)" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

export const ITEM_ICON_IDS = Object.freeze(Object.keys(ITEM_ICON_DEFS));
