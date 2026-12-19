/**
 * 「神諭賜福（Oracle Blessing）」石碑三選一資料表（16 種 100% 原創流派強化）
 * 觸發時機：第 2、4、7 關備戰階段開始時
 */

export const BLESSING_TRIGGER_STAGES = Object.freeze([2, 4, 7]);

export const BLESSINGS = Object.freeze([
  {
    id: 'double_altar_power',
    name: '神壇倍增',
    tier: 'gold',
    desc: '所有己方「神壇靈格」加成效果翻倍（200%）',
    effect: { altarMultiplier: 2 },
  },
  {
    id: 'free_oracle_reroll',
    name: '命運重鑄',
    tier: 'silver',
    desc: '每回合開始獲得 1 次免費商店刷新，並立即獲得 +4 聖幣',
    effect: { freeRerollPerRound: 1, instantGold: 4 },
  },
  {
    id: 'aether_vault',
    name: '神域金庫',
    tier: 'gold',
    desc: '立即獲得 +12 聖幣，利息上限提高至 +7',
    effect: { instantGold: 12, interestCapBonus: 2 },
  },
  {
    id: 'celestial_expansion',
    name: '諸神同行',
    tier: 'prismatic',
    desc: '己方可上場人數上限額外 +1',
    effect: { bonusBoardCap: 1 },
  },
  {
    id: 'eastern_phantom',
    name: '天庭幻影',
    tier: 'gold',
    desc: '己方全隊閃避 +12%，東方天庭英雄攻擊額外 +20%',
    effect: { teamDodgeBonus: 0.12, pantheonAtkBonus: { eastern: 0.2 } },
  },
  {
    id: 'olympus_bastion',
    name: '奧林匹斯聖盾',
    tier: 'gold',
    desc: '開戰己方全隊獲得 220 點額外護盾',
    effect: { teamStartShield: 220 },
  },
  {
    id: 'asgard_bloodfury',
    name: '英靈狂血',
    tier: 'gold',
    desc: '己方全隊攻速 +18%，普攻附帶 10% 吸血',
    effect: { teamAttackSpeedPct: 0.18, teamLifestealPct: 0.1 },
  },
  {
    id: 'solar_blessing',
    name: '日輪聖焰',
    tier: 'gold',
    desc: '己方全隊最大生命 +18%，每秒回復 2% 最大生命',
    effect: { teamMaxHpPct: 0.18, teamRegenPctPerSec: 0.02 },
  },
  {
    id: 'thunder_surge',
    name: '雷霆充能',
    tier: 'silver',
    desc: '開戰己方全隊額外獲得 +25 魔力',
    effect: { teamStartMana: 25 },
  },
  {
    id: 'arcane_overflow',
    name: '神諭湧動',
    tier: 'gold',
    desc: '己方全隊每秒額外回魔 +5，技能威力 +20%',
    effect: { teamManaPerSec: 5, teamSkillPowerPct: 0.2 },
  },
  {
    id: 'sharpshooter_oath',
    name: '百步穿楊',
    tier: 'silver',
    desc: '己方全隊暴擊率 +20%，攻擊 +12%',
    effect: { teamCritChance: 0.2, teamAtkPct: 0.12 },
  },
  {
    id: 'iron_phalanx',
    name: '神殿壁壘',
    tier: 'silver',
    desc: '己方全隊獲得 15% 傷害減免',
    effect: { teamDamageReductionPct: 0.15 },
  },
  {
    id: 'divine_smithing',
    name: '神匠天賜',
    tier: 'gold',
    desc: '立即獲得 2 件隨機基礎神材，加速神器鍛造',
    effect: { grantMaterials: 2 },
  },
  {
    id: 'wisdom_scroll',
    name: '古神密卷',
    tier: 'silver',
    desc: '立即獲得 +8 經驗值與 +4 聖幣',
    effect: { instantXp: 8, instantGold: 4 },
  },
  {
    id: 'sanctuary_mend',
    name: '聖泉祈願',
    tier: 'silver',
    desc: '立即回復 20 點玩家生命，並獲得 +6 聖幣',
    effect: { healPlayerHp: 20, instantGold: 6 },
  },
  {
    id: 'mythic_ascension',
    name: '神格覺醒',
    tier: 'prismatic',
    desc: '己方 2★ 以上英雄攻擊 +25%、最大生命 +25%',
    effect: { highStarAtkPct: 0.25, highStarHpPct: 0.25 },
  },
  {
    id: 'mythic_artifact_vault',
    name: '遠古聖遺物寶匣',
    tier: 'prismatic',
    desc: '立即獲得 1 件隨機高級「遠古神話聖遺物」與 +4 聖幣',
    effect: { grantMythicArtifact: 1, instantGold: 4 },
  },
]);

export const BLESSING_MAP = Object.freeze(
  Object.fromEntries(BLESSINGS.map((b) => [b.id, b]))
);

export function getBlessingById(id) {
  return BLESSING_MAP[id] ?? null;
}
