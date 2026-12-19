/**
 * 神裔共鳴資料表：5 大神話陣營 × 4 大職階（多層遞進專屬神力，收集越多英雄威力越高）
 */

export const PANTHEON_SYNERGIES = Object.freeze({
  eastern: {
    id: 'eastern',
    name: '東方天庭',
    powerSummary: '神兵增傷＋施法閃避',
    tiers: [
      { count: 2, bonusAttackDamagePct: 0.15, castDodgeBonus: 0.15, desc: '普攻增傷 +15%，施法後閃避 +15%' },
      { count: 3, bonusAttackDamagePct: 0.25, castDodgeBonus: 0.22, desc: '普攻增傷 +25%，施法後閃避 +22%' },
      { count: 4, bonusAttackDamagePct: 0.4, castDodgeBonus: 0.34, desc: '普攻增傷 +40%，施法後閃避 +34%' },
    ],
  },
  greek: {
    id: 'greek',
    name: '奧林匹斯',
    powerSummary: '開戰聖盾＋護盾增傷',
    tiers: [
      { count: 2, startShieldPct: 0.16, shieldedDamagePct: 0.12, desc: '開戰獲得 16% 護盾，持盾傷害 +12%' },
      { count: 3, startShieldPct: 0.24, shieldedDamagePct: 0.18, desc: '開戰獲得 24% 護盾，持盾傷害 +18%' },
      { count: 4, startShieldPct: 0.36, shieldedDamagePct: 0.28, desc: '開戰獲得 36% 護盾，持盾傷害 +28%' },
    ],
  },
  norse: {
    id: 'norse',
    name: '阿斯嘉特',
    powerSummary: '殘血狂暴＋全能吸血',
    tiers: [
      { count: 2, maxMissingHpAsBonus: 0.35, lifestealPct: 0.12, desc: '損血最高增傷 +35%，吸血 +12%' },
      { count: 3, maxMissingHpAsBonus: 0.52, lifestealPct: 0.18, desc: '損血最高增傷 +52%，吸血 +18%' },
      { count: 4, maxMissingHpAsBonus: 0.75, lifestealPct: 0.28, desc: '損血最高增傷 +75%，吸血 +28%' },
    ],
  },
  egyptian: {
    id: 'egyptian',
    name: '太陽神殿',
    powerSummary: '擊殺全隊回血＋烈陽灼燒',
    tiers: [
      { count: 2, onKillTeamHeal: 80, burnOnAttack: 8, desc: '擊殺全隊回血 80，攻擊附帶灼燒 8' },
      { count: 3, onKillTeamHeal: 130, burnOnAttack: 13, desc: '擊殺全隊回血 130，攻擊附帶灼燒 13' },
      { count: 4, onKillTeamHeal: 210, burnOnAttack: 22, desc: '擊殺全隊回血 210，攻擊附帶灼燒 22' },
    ],
  },
  japanese: {
    id: 'japanese',
    name: '高天原',
    powerSummary: '破甲穿透＋全隊技能增幅',
    tiers: [
      { count: 2, armorPenPct: 0.22, teamSkillPowerPct: 0.16, desc: '破甲 22%，全隊技能傷害 +16%' },
      { count: 3, armorPenPct: 0.34, teamSkillPowerPct: 0.26, desc: '破甲 34%，全隊技能傷害 +26%' },
      { count: 4, armorPenPct: 0.5, teamSkillPowerPct: 0.42, desc: '破甲 50%，全隊技能傷害 +42%' },
    ],
  },
  babylon: {
    id: 'babylon',
    name: '古巴比倫天門',
    powerSummary: '全隊金光增傷＋擊殺額外掉聖幣',
    tiers: [
      { count: 2, teamDamageBonusPct: 0.14, bonusGoldOnKill: 1, maxBonusGold: 2, desc: '全隊攻法傷害 +14%，擊殺敵人額外獲 +1 聖幣（每場上限 2）' },
      { count: 3, teamDamageBonusPct: 0.24, bonusGoldOnKill: 1, maxBonusGold: 4, desc: '全隊攻法傷害 +24%，擊殺敵人額外獲 +1 聖幣（每場上限 4）' },
      { count: 4, teamDamageBonusPct: 0.38, bonusGoldOnKill: 2, maxBonusGold: 6, desc: '王之寶庫：全隊攻法傷害 +38%，擊殺額外獲 +2 聖幣（每場上限 6）' },
    ],
  },
  celtic: {
    id: 'celtic',
    name: '凱爾特聖林',
    powerSummary: '翡翠回血＋德魯伊暴擊',
    tiers: [
      { count: 2, teamRegenPctPerSec: 0.025, teamCritChance: 0.15, desc: '全隊每秒回血 +2.5%，暴擊率 +15%' },
      { count: 3, teamRegenPctPerSec: 0.045, teamCritChance: 0.26, desc: '全隊每秒回血 +4.5%，暴擊率 +26%' },
      { count: 4, teamRegenPctPerSec: 0.07, teamCritChance: 0.4, desc: '聖林永生：全隊每秒回血 +7%，暴擊率 +40%' },
    ],
  },
  maya: {
    id: 'maya',
    name: '瑪雅星曆',
    powerSummary: '開戰充能＋日蝕破甲',
    tiers: [
      { count: 2, teamStartMana: 18, teamArmorPenPct: 0.2, desc: '開戰全隊初始魔力 +18，無視護甲 +20%' },
      { count: 3, teamStartMana: 32, teamArmorPenPct: 0.35, desc: '開戰全隊初始魔力 +32，無視護甲 +35%' },
      { count: 4, teamStartMana: 50, teamArmorPenPct: 0.55, desc: '星曆日蝕：開戰全隊初始魔力 +50，無視護甲 +55%' },
    ],
  },
  avalon: {
    id: 'avalon',
    name: '阿瓦隆圓桌',
    powerSummary: '圓桌聖盾＋全隊減傷',
    tiers: [
      { count: 2, teamStartShield: 180, teamDamageReductionPct: 0.1, desc: '開戰全隊護盾 +180，傷害減免 +10%' },
      { count: 3, teamStartShield: 340, teamDamageReductionPct: 0.18, desc: '開戰全隊護盾 +340，傷害減免 +18%' },
      { count: 4, teamStartShield: 560, teamDamageReductionPct: 0.28, desc: '聖約永固：開戰全隊護盾 +560，傷害減免 +28%' },
    ],
  },
  slavic: {
    id: 'slavic',
    name: '斯拉夫寒冬',
    powerSummary: '極地狂速＋冰霜灼燒',
    tiers: [
      { count: 2, teamAttackSpeedPct: 0.16, teamAtkPct: 0.1, desc: '全隊攻速 +16%，攻擊力 +10%' },
      { count: 3, teamAttackSpeedPct: 0.28, teamAtkPct: 0.18, desc: '全隊攻速 +28%，攻擊力 +18%' },
      { count: 4, teamAttackSpeedPct: 0.45, teamAtkPct: 0.3, desc: '寒冬神威：全隊攻速 +45%，攻擊力 +30%' },
    ],
  },
});

export const ROLE_SYNERGIES = Object.freeze({
  guardian: {
    id: 'guardian',
    name: '神盾衛士',
    powerSummary: '全隊金盾＋固定減傷',
    tiers: [
      { count: 2, flatShield: 220, damageReductionPct: 0.12, desc: '全隊護盾 +220，減傷 +12%' },
      { count: 4, flatShield: 500, damageReductionPct: 0.24, desc: '全隊護盾 +500，減傷 +24%' },
      { count: 6, flatShield: 850, damageReductionPct: 0.36, desc: '全隊護盾 +850，減傷 +36%' },
      { count: 8, flatShield: 1400, damageReductionPct: 0.5, desc: '神域不滅：全隊護盾 +1400，減傷 +50%' },
    ],
  },
  vanguard: {
    id: 'vanguard',
    name: '破陣戰士',
    powerSummary: '物攻飆升＋無視護甲',
    tiers: [
      { count: 2, atkPct: 0.18, armorPenPct: 0.2, desc: '攻擊 +18%，破甲 +20%' },
      { count: 4, atkPct: 0.38, armorPenPct: 0.4, desc: '攻擊 +38%，破甲 +40%' },
      { count: 6, atkPct: 0.65, armorPenPct: 0.6, desc: '攻擊 +65%，破甲 +60%' },
      { count: 8, atkPct: 1.0, armorPenPct: 0.85, desc: '戰神降世：攻擊 +100%，破甲 +85%' },
    ],
  },
  oracle: {
    id: 'oracle',
    name: '雷霆神諭',
    powerSummary: '極速回魔＋法傷爆發',
    tiers: [
      { count: 2, manaPerSec: 6, skillPowerPct: 0.18, desc: '每秒回魔 +6，法傷 +18%' },
      { count: 4, manaPerSec: 14, skillPowerPct: 0.4, desc: '每秒回魔 +14，法傷 +40%' },
      { count: 6, manaPerSec: 24, skillPowerPct: 0.7, desc: '每秒回魔 +24，法傷 +70%' },
      { count: 8, manaPerSec: 40, skillPowerPct: 1.15, desc: '神諭天降：每秒回魔 +40，法傷 +115%' },
    ],
  },
  marksman: {
    id: 'marksman',
    name: '神弓獵手',
    powerSummary: '攻速狂飆＋致命暴擊',
    tiers: [
      { count: 2, attackSpeedPct: 0.22, critChance: 0.15, desc: '攻速 +22%，暴擊率 +15%' },
      { count: 4, attackSpeedPct: 0.48, critChance: 0.3, desc: '攻速 +48%，暴擊率 +30%' },
      { count: 6, attackSpeedPct: 0.8, critChance: 0.5, desc: '攻速 +80%，暴擊率 +50%' },
      { count: 8, attackSpeedPct: 1.25, critChance: 0.75, desc: '穿雲百步：攻速 +125%，暴擊率 +75%' },
    ],
  },
});
