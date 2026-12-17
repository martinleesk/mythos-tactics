/**
 * 原創「神域小靈獸化身（Spirit Guardian Tacticians）」設定表
 * 100% 原創世界神話可愛夥伴，可於主大廳自由切換，場上走動、慶祝並於結算時發射神光
 */

export const TACTICIANS = Object.freeze([
  {
    id: 'jade_dragon',
    name: '玉雲小龍',
    icon: '🐉',
    subtitle: '東方天庭 · 騰雲瑞獸',
    bodyColor: 0x5ed6b3,
    bellyColor: 0xfff1cc,
    accentColor: 0xf5c542,
    glowColor: 0x6ee7c7,
  },
  {
    id: 'moon_rabbit',
    name: '月宮玉兔',
    icon: '🐇',
    subtitle: '高天原 · 搗藥靈兔',
    bodyColor: 0xfaf6f0,
    bellyColor: 0xfdecf4,
    accentColor: 0xf6c94d,
    glowColor: 0xfde68a,
  },
  {
    id: 'sun_griffin',
    name: '聖日小獅鷲',
    icon: '🦅',
    subtitle: '奧林匹斯 · 晨曦騎士',
    bodyColor: 0xf8d483,
    bellyColor: 0xfff6db,
    accentColor: 0xf4b93d,
    glowColor: 0xfde047,
  },
]);

export function getTacticianById(id) {
  return TACTICIANS.find((t) => t.id === id) ?? TACTICIANS[0];
}
