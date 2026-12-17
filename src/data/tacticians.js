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
    bodyColor: 0x10b981,
    bellyColor: 0xfef3c7,
    accentColor: 0xfacc15,
    glowColor: 0x34d399,
  },
  {
    id: 'moon_rabbit',
    name: '月宮玉兔',
    icon: '🐇',
    subtitle: '高天原 · 搗藥靈兔',
    bodyColor: 0xf8fafc,
    bellyColor: 0xfce7f3,
    accentColor: 0xf472b6,
    glowColor: 0xfde047,
  },
  {
    id: 'sun_griffin',
    name: '聖日小獅鷲',
    icon: '🦅',
    subtitle: '奧林匹斯 · 晨曦神鳥',
    bodyColor: 0xf59e0b,
    bellyColor: 0xfffbeb,
    accentColor: 0x38bdf8,
    glowColor: 0xfde047,
  },
]);

export function getTacticianById(id) {
  return TACTICIANS.find((t) => t.id === id) ?? TACTICIANS[0];
}
