/**
 * 神裔共鳴資料表：4 大神話陣營 × 4 大職階
 */

export const PANTHEON_SYNERGIES = Object.freeze({
  eastern: {
    id: 'eastern',
    name: '東方天庭',
    tiers: [
      { count: 2, bonusAttackDamagePct: 0.15, castDodgeBonus: 0.15 },
      { count: 4, bonusAttackDamagePct: 0.35, castDodgeBonus: 0.3 },
    ],
  },
  greek: {
    id: 'greek',
    name: '奧林匹斯',
    tiers: [
      { count: 2, startShieldPct: 0.16, shieldedDamagePct: 0.12 },
      { count: 4, startShieldPct: 0.32, shieldedDamagePct: 0.25 },
    ],
  },
  norse: {
    id: 'norse',
    name: '阿斯嘉特',
    tiers: [
      { count: 2, maxMissingHpAsBonus: 0.35, lifestealPct: 0.12 },
      { count: 4, maxMissingHpAsBonus: 0.7, lifestealPct: 0.25 },
    ],
  },
  egyptian: {
    id: 'egyptian',
    name: '太陽神殿',
    tiers: [
      { count: 2, onKillTeamHeal: 80, burnOnAttack: 8 },
      { count: 4, onKillTeamHeal: 180, burnOnAttack: 18 },
    ],
  },
  japanese: {
    id: 'japanese',
    name: '高天原',
    tiers: [
      { count: 2, armorPenPct: 0.22, teamSkillPowerPct: 0.16 },
      { count: 4, armorPenPct: 0.45, teamSkillPowerPct: 0.36 },
    ],
  },
});

export const ROLE_SYNERGIES = Object.freeze({
  guardian: {
    id: 'guardian',
    name: '神盾衛士',
    tiers: [
      { count: 2, flatShield: 220, damageReductionPct: 0.12 },
      { count: 4, flatShield: 500, damageReductionPct: 0.24 },
    ],
  },
  vanguard: {
    id: 'vanguard',
    name: '破陣戰士',
    tiers: [
      { count: 2, atkPct: 0.18, armorPenPct: 0.2 },
      { count: 4, atkPct: 0.38, armorPenPct: 0.4 },
    ],
  },
  oracle: {
    id: 'oracle',
    name: '雷霆神諭',
    tiers: [
      { count: 2, manaPerSec: 6, skillPowerPct: 0.18 },
      { count: 4, manaPerSec: 14, skillPowerPct: 0.4 },
    ],
  },
  marksman: {
    id: 'marksman',
    name: '神弓獵手',
    tiers: [
      { count: 2, attackSpeedPct: 0.22, critChance: 0.15 },
      { count: 4, attackSpeedPct: 0.48, critChance: 0.3 },
    ],
  },
});
