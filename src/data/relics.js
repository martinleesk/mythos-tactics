/**
 * 「神器鍛造（Relic Forge）」基礎神材與兩兩合成神話神器資料表（100% 原創）
 */

export const MATERIALS = Object.freeze({
  thunder_crystal: {
    id: 'thunder_crystal',
    name: '雷晶',
    icon: '⚡',
    desc: '開戰魔力 +15，技能威力 +10%',
    stats: { startMana: 15, skillPowerPct: 0.1 },
  },
  divine_iron: {
    id: 'divine_iron',
    name: '神鐵',
    icon: '⚒',
    desc: '攻擊 +18，護甲 +10',
    stats: { flatAtk: 18, flatArmor: 10 },
  },
  spirit_jade: {
    id: 'spirit_jade',
    name: '靈玉',
    icon: '❖',
    desc: '最大生命 +180，每秒回血 +1.5%',
    stats: { flatHp: 180, regenPctPerSec: 0.015 },
  },
  sacred_feather: {
    id: 'sacred_feather',
    name: '聖羽',
    icon: '🪶',
    desc: '攻速 +15%，閃避 +8%',
    stats: { attackSpeedPct: 0.15, dodgeBonus: 0.08 },
  },
  mythic_seal: {
    id: 'mythic_seal',
    name: '神域金印',
    icon: '🔱',
    desc: '可與任意神材鍛造職階轉職紋章，或雙金印合成「諸神王冠（人口 +1）」',
    stats: { flatHp: 120, flatAtk: 10 },
  },
});

export const MATERIAL_IDS = Object.freeze(Object.keys(MATERIALS));

/**
 * 10 件原創神話神器（4 種基礎神材兩兩組合，含同材鍛造）
 */
export const RELICS = Object.freeze([
  {
    id: 'golden_cudgel',
    name: '金箍棒',
    icon: '🥢',
    recipe: ['divine_iron', 'sacred_feather'],
    desc: '攻擊 +45、攻速 +30%、暴擊 +15%',
    stats: { flatAtk: 45, attackSpeedPct: 0.3, critChance: 0.15 },
  },
  {
    id: 'mjolnir_hammer',
    name: '雷神之錘',
    icon: '🔨',
    recipe: ['thunder_crystal', 'divine_iron'],
    desc: '攻擊 +38、開戰魔力 +30、技能威力 +28%',
    stats: { flatAtk: 38, startMana: 30, skillPowerPct: 0.28 },
  },
  {
    id: 'aegis_shield',
    name: '雅典娜神盾',
    icon: '🛡',
    recipe: ['divine_iron', 'spirit_jade'],
    desc: '最大生命 +360、護甲 +28、開戰護盾 +260',
    stats: { flatHp: 360, flatArmor: 28, startShield: 260 },
  },
  {
    id: 'eye_of_horus',
    name: '荷魯斯之眼',
    icon: '👁',
    recipe: ['thunder_crystal', 'sacred_feather'],
    desc: '攻速 +28%、每秒回魔 +7、暴擊 +20%',
    stats: { attackSpeedPct: 0.28, manaPerSec: 7, critChance: 0.2 },
  },
  {
    id: 'solar_scepter',
    name: '日輪聖杖',
    icon: '☀',
    recipe: ['thunder_crystal', 'thunder_crystal'],
    desc: '開戰魔力 +45、技能威力 +45%、每秒回魔 +6',
    stats: { startMana: 45, skillPowerPct: 0.45, manaPerSec: 6 },
  },
  {
    id: 'titan_greatsword',
    name: '破界神劍',
    icon: '⚔',
    recipe: ['divine_iron', 'divine_iron'],
    desc: '攻擊 +68、破防 +30%',
    stats: { flatAtk: 68, armorPenPct: 0.3 },
  },
  {
    id: 'immortal_chalice',
    name: '不死聖杯',
    icon: '🏆',
    recipe: ['spirit_jade', 'spirit_jade'],
    desc: '最大生命 +520、每秒回血 +5%',
    stats: { flatHp: 520, regenPctPerSec: 0.05 },
  },
  {
    id: 'zephyr_wings',
    name: '疾風神翼',
    icon: '🪽',
    recipe: ['sacred_feather', 'sacred_feather'],
    desc: '攻速 +48%、閃避 +22%',
    stats: { attackSpeedPct: 0.48, dodgeBonus: 0.22 },
  },
  {
    id: 'lotus_lamp',
    name: '寶蓮神燈',
    icon: '🪷',
    recipe: ['thunder_crystal', 'spirit_jade'],
    desc: '最大生命 +280、開戰魔力 +30、技能威力 +25%、每秒回血 +2.5%',
    stats: { flatHp: 280, startMana: 30, skillPowerPct: 0.25, regenPctPerSec: 0.025 },
  },
  {
    id: 'phoenix_cloak',
    name: '鳳羽仙袍',
    icon: '🔥',
    recipe: ['spirit_jade', 'sacred_feather'],
    desc: '最大生命 +300、閃避 +18%、吸血 +16%',
    stats: { flatHp: 300, dodgeBonus: 0.18, lifestealPct: 0.16 },
  },
  // === 轉職紋章與諸神王冠（解鎖 6/8、8/8 終極職階羈絆）===
  {
    id: 'emblem_guardian',
    name: '神盾紋章',
    icon: '🛡️',
    recipe: ['mythic_seal', 'spirit_jade'],
    grantRole: 'guardian',
    desc: '裝備者額外獲得【神盾衛士】職階羈絆；最大生命 +280、護甲 +18',
    stats: { flatHp: 280, flatArmor: 18 },
  },
  {
    id: 'emblem_vanguard',
    name: '破陣紋章',
    icon: '⚔️',
    recipe: ['mythic_seal', 'divine_iron'],
    grantRole: 'vanguard',
    desc: '裝備者額外獲得【破陣戰士】職階羈絆；攻擊 +35、破防 +18%',
    stats: { flatAtk: 35, armorPenPct: 0.18 },
  },
  {
    id: 'emblem_oracle',
    name: '神諭紋章',
    icon: '⚡',
    recipe: ['mythic_seal', 'thunder_crystal'],
    grantRole: 'oracle',
    desc: '裝備者額外獲得【雷霆神諭】職階羈絆；開戰魔力 +25、技能威力 +25%',
    stats: { startMana: 25, skillPowerPct: 0.25 },
  },
  {
    id: 'emblem_marksman',
    name: '神弓紋章',
    icon: '🏹',
    recipe: ['mythic_seal', 'sacred_feather'],
    grantRole: 'marksman',
    desc: '裝備者額外獲得【神弓獵手】職階羈絆；攻速 +28%、暴擊 +15%',
    stats: { attackSpeedPct: 0.28, critChance: 0.15 },
  },
  {
    id: 'pantheon_crown',
    name: '諸神王冠',
    icon: '👑',
    recipe: ['mythic_seal', 'mythic_seal'],
    teamSizeBonus: 1,
    desc: '上場人數上限 +1；裝備者全屬性大幅強化（生命 +300、攻擊 +25、攻速 +15%）',
    stats: { flatHp: 300, flatAtk: 25, attackSpeedPct: 0.15 },
  },
]);

export const RELIC_MAP = Object.freeze(
  Object.fromEntries(RELICS.map((r) => [r.id, r]))
);

export function makeRecipeKey(matA, matB) {
  return [matA, matB].sort().join('+');
}

export const RECIPE_MAP = Object.freeze(
  Object.fromEntries(RELICS.map((r) => [makeRecipeKey(r.recipe[0], r.recipe[1]), r]))
);

export function findRelicByMaterials(matA, matB) {
  return RECIPE_MAP[makeRecipeKey(matA, matB)] ?? null;
}

export function getItemById(itemId) {
  return RELIC_MAP[itemId] ?? MATERIALS[itemId] ?? null;
}
