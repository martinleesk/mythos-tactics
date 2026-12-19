/**
 * 原創「一鍵陣容推薦助手（Comp Advisor）」預設陣容表
 * 啟用後，商店刷新到對應目標英雄時會自動亮起「⭐ 推薦」金光標記，新手零門檻爽玩
 */

export const RECOMMENDED_COMPS = Object.freeze([
  {
    id: 'eastern_brawler',
    name: '東方齊天戰陣',
    icon: '🔥',
    summary: '孫悟空＋哪吒前排爆發，配九尾狐後排收割',
    heroIds: ['sun_wukong', 'nezha', 'nine_tailed_fox', 'athena', 'thor'],
  },
  {
    id: 'olympus_thunder',
    name: '奧林匹斯雷潮',
    icon: '⚡',
    summary: '開場全隊神盾，宙斯與波塞冬雙重範圍法爆',
    heroIds: ['zeus', 'athena', 'poseidon', 'anubis', 'ra'],
  },
  {
    id: 'takamagahara_blade',
    name: '高天原櫻月斬',
    icon: '🌸',
    summary: '高天原高額破甲，須佐之男與八岐大蛇撕裂防線',
    heroIds: ['amaterasu', 'susanoo', 'tsukuyomi', 'orochi', 'horus'],
  },
  {
    id: 'asgard_shield',
    name: '阿斯嘉特英靈盾',
    icon: '🛡',
    summary: '索爾＋瓦爾基麗殘血狂戰，配雙神盾穩如泰山',
    heroIds: ['thor', 'valkyrie', 'loki', 'athena', 'nezha'],
  },
  {
    id: 'babylon_treasury',
    name: '巴比倫王之寶庫',
    icon: '👑',
    summary: '古巴比倫天門擊殺爆金幣，滾經濟追 5 費吉爾伽美什主宰全場',
    heroIds: ['enkidu', 'ishtar', 'marduk', 'gilgamesh', 'izanagi'],
  },
]);

export function getRecommendedCompById(id) {
  return RECOMMENDED_COMPS.find((c) => c.id === id) ?? null;
}
