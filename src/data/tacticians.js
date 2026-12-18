/**
 * 原創「神域守護靈／弈使（Spirit Guardian Tacticians）」設定表（8 位精選陣容）
 * 涵蓋高飽和日系動漫修長靈獸（5 位）、人形神使（2 位）與星象靈偶（1 位）
 * 向下兼容舊版 ID（jade_dragon / moon_rabbit / sun_griffin），避免舊玩家存檔失效
 */

export const TACTICIANS = Object.freeze([
  {
    id: 'flame_hero',
    name: '焚天靈俠',
    icon: '🔥',
    kind: 'human',
    subtitle: '東方天庭 · 齊天靈使',
    bodyColor: 0x261c24,
    bellyColor: 0xb91c1c,
    accentColor: 0xf5c542,
    glowColor: 0xf97316,
  },
  {
    id: 'sword_maiden',
    name: '星穹劍姬',
    icon: '⚔️',
    kind: 'human',
    subtitle: '奧林匹斯 · 天界神女',
    bodyColor: 0xf1f5f9,
    bellyColor: 0x3b5998,
    accentColor: 0x38bdf8,
    glowColor: 0x7dd3fc,
  },
  {
    id: 'astral_spirit',
    name: '星象靈偶',
    icon: '✦',
    kind: 'astral',
    subtitle: '星界聖域 · 天穹光靈',
    bodyColor: 0x1e293b,
    bellyColor: 0x0f172a,
    accentColor: 0x2dd4bf,
    glowColor: 0x5eead4,
  },
  {
    id: 'moon_fox',
    name: '幽月星狐',
    icon: '🌙',
    kind: 'beast',
    subtitle: '高天原 · 星空靈狐',
    bodyColor: 0x3b3578,
    bellyColor: 0x93c5fd,
    accentColor: 0xfde047,
    glowColor: 0x60a5fa,
  },
  {
    id: 'jade_kirin',
    name: '翡翠雲麟',
    icon: '🦌',
    kind: 'beast',
    subtitle: '東方天庭 · 碧玉仙鹿',
    bodyColor: 0x1f8a70,
    bellyColor: 0xa7f3d0,
    accentColor: 0xf5c542,
    glowColor: 0x34d399,
  },
  {
    id: 'solar_wolf',
    name: '熾陽神狼',
    icon: '☀️',
    kind: 'beast',
    subtitle: '阿斯嘉特 · 日輪神狼',
    bodyColor: 0xb91c1c,
    bellyColor: 0x291717,
    accentColor: 0xfbbf24,
    glowColor: 0xf97316,
  },
  {
    id: 'thunder_tiger',
    name: '雷鳴黑虎',
    icon: '⚡',
    kind: 'beast',
    subtitle: '東方天庭 · 雷霆黑虎',
    bodyColor: 0x172033,
    bellyColor: 0x38bdf8,
    accentColor: 0xfacc15,
    glowColor: 0x38bdf8,
  },
  {
    id: 'gold_pegasus',
    name: '金曦天馬',
    icon: '🪽',
    kind: 'beast',
    subtitle: '奧林匹斯 · 晨曦天馬',
    bodyColor: 0xd9a043,
    bellyColor: 0x60a5fa,
    accentColor: 0x38bdf8,
    glowColor: 0xfde68a,
  },
]);

const LEGACY_ID_MAP = Object.freeze({
  jade_dragon: 'jade_kirin',
  moon_rabbit: 'moon_fox',
  sun_griffin: 'solar_wolf',
});

export function getTacticianById(id) {
  const mapped = LEGACY_ID_MAP[id] ?? id;
  return TACTICIANS.find((t) => t.id === mapped) ?? TACTICIANS[0];
}
