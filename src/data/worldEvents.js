/**
 * 「世界奇觀法則（Mythic World Events）」— 每局開局隨機降臨 1 項全場神域規則
 * 大幅提升重玩新鮮感，令每一局都有截然不同嘅爽快營運體驗
 */

export const WORLD_EVENTS = Object.freeze([
  {
    id: 'golden_treasury',
    name: '天庭金庫',
    icon: '💰',
    desc: '開局額外獲得 +12 聖幣與 1 枚神域金印（可鍛造轉職紋章）',
    effect: { startGold: 12, grantSeal: true },
  },
  {
    id: 'triple_altars',
    name: '三壇共鳴',
    icon: '✦',
    desc: '本局棋盤固定刷出 3 座神壇靈格，且靈格屬性全面翻倍！',
    effect: { altarCount: 3, altarMultiplier: 2 },
  },
  {
    id: 'rapid_overtime',
    name: '疾風狂戰域',
    icon: '⚡',
    desc: '全場英雄攻速 +20%、每秒額外回魔 +4，戰鬥極速高能！',
    effect: { teamAttackSpeedPct: 0.2, teamManaPerSec: 4 },
  },
  {
    id: 'titan_colossus',
    name: '泰坦巨神化',
    icon: '👑',
    desc: '全隊最大生命 +18%、攻擊力 +12%，正面硬碰極致爽感！',
    effect: { teamMaxHpPct: 0.18, teamAtkPct: 0.12 },
  },
  {
    id: 'blessed_forge',
    name: '神匠奇蹟',
    icon: '⚒',
    desc: '開局直接獲贈 2 件隨機基礎神材與額外 1 個裝備拆卸器！',
    effect: { bonusMaterials: 2, bonusRemovers: 1 },
  },
  {
    id: 'celestial_bounty',
    name: '星穹免費抽',
    icon: '🎲',
    desc: '每回合額外獲贈 1 次免費商店刷新＋開局 1 次免費刷新！',
    effect: { freeRerollPerRound: 1, startFreeRerolls: 1 },
  },
]);

export function rollWorldEvent(rng = Math.random) {
  return WORLD_EVENTS[Math.floor(rng() * WORLD_EVENTS.length)] ?? WORLD_EVENTS[0];
}

export function getWorldEventById(id) {
  return WORLD_EVENTS.find((e) => e.id === id) ?? null;
}
