/**
 * 商店一次性「戰術神諭秘卷（Tactical Charms）」— 借鏡 TFT S12 奇遇法術
 * 每回合於商店隨機刷出 1 張，花費 2–4 聖幣即買即生效（每回合限購 1 次），解決後期經濟溢出與臨場翻盤博弈！
 */

export const TACTICAL_CHARMS = Object.freeze([
  {
    id: 'charm_war_horn',
    name: '戰神號角',
    icon: '📯',
    cost: 2,
    desc: '本回合戰鬥全隊攻擊力 +22%',
    effect: { teamAtkPct: 0.22 },
  },
  {
    id: 'charm_aegis_ward',
    name: '聖盾結界',
    icon: '🛡️',
    cost: 2,
    desc: '本回合開戰全隊獲得 320 點護盾',
    effect: { teamStartShield: 320 },
  },
  {
    id: 'charm_thunder_surge',
    name: '雷霆灌注',
    icon: '⚡',
    cost: 3,
    desc: '本回合開戰全隊初始魔力 +35，搶先連環開大',
    effect: { teamStartMana: 35 },
  },
  {
    id: 'charm_hourglass',
    name: '時光沙漏',
    icon: '⏳',
    cost: 2,
    desc: '立即獲得 2 次免費商店刷新（追 3★ 必買）',
    effect: { instantFreeRerolls: 2 },
  },
  {
    id: 'charm_forge_crate',
    name: '神匠禮盒',
    icon: '⚒️',
    cost: 4,
    desc: '立即隨機獲得 1 件基礎神材',
    effect: { instantMaterial: 1 },
  },
  {
    id: 'charm_midas_touch',
    name: '點金神諭',
    icon: '💰',
    cost: 2,
    desc: '本回合全隊攻速 +18% 並立即返還 1 點經驗',
    effect: { teamAttackSpeedPct: 0.18, instantXp: 2 },
  },
]);

export function rollShopCharm(rng = Math.random) {
  return TACTICAL_CHARMS[Math.floor(rng() * TACTICAL_CHARMS.length)] ?? TACTICAL_CHARMS[0];
}

export function getCharmById(id) {
  return TACTICAL_CHARMS.find((c) => c.id === id) ?? null;
}
