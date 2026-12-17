/**
 * 商業手遊級原創向量 SVG 圖騰庫（徹底取代介面中嘅 Emoji，統一鎏金雕花美術風格）
 */

const PATHS = Object.freeze({
  home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5.5 9.5V20h5v-5.5h3V20h5V9.5"/>',
  heart: '<path fill="currentColor" stroke="none" d="M12 21s-7.5-4.6-9.5-9.1C1 8.4 3.1 4.5 6.8 4.5c2.1 0 3.7 1.1 5.2 2.9 1.5-1.8 3.1-2.9 5.2-2.9 3.7 0 5.8 3.9 4.3 7.4C19.5 16.4 12 21 12 21z"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M12 6.5l3.2 5.5L12 17.5 8.8 12z" fill="currentColor" stroke="none"/>',
  level: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 8v8M8.5 11.5L12 8l3.5 3.5"/>',
  flame: '<path fill="currentColor" stroke="none" d="M12.5 2c.3 3.2-2.2 4.9-2.2 7.4 0 1.4 1 2.4 2.3 2.4 1.6 0 2.6-1.5 2.4-3.7 2.4 1.6 4 4.3 4 7.1A7 7 0 1 1 5 15.2c0-3.6 2.3-6.6 5.4-8.8.7-.5 1.6-2 2.1-4.4z"/>',
  frost: '<path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1"/>',
  swords: '<path d="M5 19l6-6M19 5l-7 7M14.5 4.5L19.5 4.5 19.5 9.5M4.5 14.5L9.5 19.5M7 14l-2.5 5.5L10 17"/><path d="M19 19l-5-5M5 5l5 5"/>',
  boss: '<path d="M4 9l3-5 3 4h4l3-4 3 5-2 9-6 3-6-3z"/><circle cx="9.5" cy="13" r="1.1" fill="currentColor"/><circle cx="14.5" cy="13" r="1.1" fill="currentColor"/>',
  crown: '<path fill="currentColor" stroke="none" d="M3 18l1.6-10 4.6 4.2L12 5.5l2.8 6.7L19.4 8 21 18H3zm0 2h18v2H3v-2z"/>',
  carousel: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3.5v6M12 14.5v6M3.5 12h6M14.5 12h6"/>',
  blessing: '<path fill="currentColor" stroke="none" d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z"/>',
  forge: '<path d="M4 15h14l2-3H6l-2 3z"/><path d="M8 15v4h8v-4M9 9l5-5 3 3-5 5"/>',
  settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v2.5M12 19v2.5M4.8 4.8l1.8 1.8M17.4 17.4l1.8 1.8M2.5 12H5M19 12h2.5M4.8 19.2l1.8-1.8M17.4 6.6l1.8-1.8"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/>',
  camera: '<rect x="3" y="7" width="13" height="10" rx="2"/><path d="M16 10l5-2.5v9L16 14"/>',
  music: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  soundOn: '<path d="M4 9.5h4l5-4v13l-5-4H4z"/><path d="M16.5 8.5a4.5 4.5 0 0 1 0 7M19 6a8 8 0 0 1 0 12"/>',
  soundOff: '<path d="M4 9.5h4l5-4v13l-5-4H4z"/><path d="M16 9l5 6M21 9l-5 6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 1 1 3.7 2.4c-.9.4-1.2 1-1.2 1.9"/><circle cx="12" cy="16.8" r="0.8" fill="currentColor"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
  unlock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 7.6-1.7"/>',
  shop: '<path d="M4 7h16l-1.5 11.5h-13L4 7z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/>',
  shield: '<path d="M12 3l8 3.2v5.8c0 4.6-3.2 7.8-8 9-4.8-1.2-8-4.4-8-9V6.2z"/>',
  range: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  mana: '<path fill="currentColor" stroke="none" d="M12 2.5C12 2.5 5.5 10 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3.5 12h17M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/>',
  gallery: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path fill="currentColor" stroke="none" d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  upgrade: '<path fill="currentColor" stroke="none" d="M12 2l3 6.2 6.8.9-5 4.7 1.3 6.7L12 17.2 5.9 20.5 7.2 13.8 2.2 9.1 9 8.2z"/>',
  trophy: '<path d="M6 4h12v4a6 6 0 0 1-12 0V4z"/><path d="M6 6H3.5a2 2 0 0 0 0 4H6M18 6h2.5a2 2 0 0 1 0 4H18M12 14v5M8 20h8"/>',
  bag: '<path d="M6 8h12l1 12H5L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  // 神系與職階專屬羈絆徽章圖騰
  eastern: '<path d="M4 10h16M6 6h12M7 10v9M17 10v9M4 19h16"/>',
  greek: '<path d="M13 2L5 13h6l-1 9 9-11h-6z" fill="currentColor" stroke="none"/>',
  norse: '<path d="M12 3v18M7 7l5-4 5 4M6 12h12M8 17l4 4 4-4"/>',
  egyptian: '<circle cx="12" cy="9" r="4"/><path d="M12 13v8M8 16h8M4 9h2M18 9h2"/>',
  japanese: '<path d="M4 7h16M6 11h12M8 7v13M16 7v13"/>',
  warrior: '<path d="M5 19l11-11M13 5h6v6M4 15l5 5"/>',
  guardian: '<path d="M12 3l7.5 3v6c0 4.5-3 7.5-7.5 9-4.5-1.5-7.5-4.5-7.5-9V6z"/><path d="M12 7v9"/>',
  mage: '<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>',
  marksman: '<circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  assassin: '<path d="M4 20L19 5M14 5h5v5M8 12l4 4"/>',
});

export function iconSvg(name, className = 'ui-ico') {
  const body = PATHS[name] ?? PATHS.blessing;
  return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
