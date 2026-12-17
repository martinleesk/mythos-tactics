/**
 * 原創「神域段位排位系統（Mythos Ranked Tiers）」純邏輯引擎
 * 6 大神話段位：青銅弈徒 → 白銀聖衛 → 黃金賢者 → 翡翠神使 → 曜紫神將 → 永恆神王
 * 禁止存取 DOM 或 Three.js
 */

export const RANK_TIERS = Object.freeze([
  { id: 'bronze',   name: '青銅弈徒', icon: '🥉', minLp: 0,    nextLp: 100,  color: '#cd7f32' },
  { id: 'silver',   name: '白銀聖衛', icon: '🥈', minLp: 100,  nextLp: 250,  color: '#cbd5e1' },
  { id: 'gold',     name: '黃金賢者', icon: '🥇', minLp: 250,  nextLp: 450,  color: '#facc15' },
  { id: 'emerald',  name: '翡翠神使', icon: '💎', minLp: 450,  nextLp: 700,  color: '#34d399' },
  { id: 'mythic',   name: '曜紫神將', icon: '👑', minLp: 700,  nextLp: 1000, color: '#c084fc' },
  { id: 'godking',  name: '永恆神王', icon: '🌟', minLp: 1000, nextLp: null, color: '#fde047' },
]);

export function getRankInfo(rawLp = 0) {
  const lp = Math.max(0, Math.floor(Number(rawLp) || 0));
  let current = RANK_TIERS[0];
  for (const tier of RANK_TIERS) {
    if (lp >= tier.minLp) current = tier;
  }
  const progressPct = current.nextLp === null
    ? 100
    : Math.min(100, Math.round(((lp - current.minLp) / (current.nextLp - current.minLp)) * 100));

  return {
    lp,
    tier: current,
    progressPct,
    lpToNext: current.nextLp === null ? 0 : Math.max(0, current.nextLp - lp),
  };
}

export function calculateRankDelta({ mode = 'trial', victory = false, stage = 1, placement = null } = {}) {
  if (mode === 'tournament') {
    const place = Number(placement) || (victory ? 1 : 6);
    if (place === 1) return 80;
    if (place === 2) return 50;
    if (place === 3) return 30;
    if (place === 4) return 15;
    return -15;
  }
  // 諸神試煉模式
  if (victory) return 65;
  if (stage >= 6) return 25;
  if (stage >= 3) return 10;
  return -10;
}

export function applyRankDelta(currentLp = 0, delta = 0) {
  const before = getRankInfo(currentLp);
  const nextLp = Math.max(0, before.lp + delta);
  const after = getRankInfo(nextLp);
  return {
    before,
    after,
    delta: nextLp - before.lp,
    promoted: after.tier.minLp > before.tier.minLp,
  };
}
