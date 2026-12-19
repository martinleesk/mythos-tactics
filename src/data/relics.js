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

/**
 * 新增 20 款「遠古神話聖遺物（Mythic Artifacts）」— 首領戰／神諭寶匣專屬掉落高級神器（總神器數升級至 35 件）
 */
export const MYTHIC_ARTIFACTS = Object.freeze([
  {
    id: 'excalibur_blade',
    name: '誓約聖劍',
    tier: 'artifact',
    desc: '攻擊 +55、暴擊 +22%、破防 +25%',
    stats: { flatAtk: 55, critChance: 0.22, armorPenPct: 0.25 },
  },
  {
    id: 'pandora_box',
    name: '潘朵拉魔匣',
    tier: 'artifact',
    desc: '全屬性 +15%、開戰魔力 +35、技能威力 +30%',
    stats: { allStatsPct: 0.15, startMana: 35, skillPowerPct: 0.3 },
  },
  {
    id: 'yata_mirror',
    name: '八咫神鏡',
    tier: 'artifact',
    desc: '生命 +420、護甲 +32、減傷 +15%',
    stats: { flatHp: 420, flatArmor: 32, damageReductionPct: 0.15 },
  },
  {
    id: 'gungnir_lance',
    name: '永恆神槍',
    tier: 'artifact',
    desc: '攻擊 +52、攻速 +25%、破防 +40%',
    stats: { flatAtk: 52, attackSpeedPct: 0.25, armorPenPct: 0.4 },
  },
  {
    id: 'ankh_eternity',
    name: '生命安卡',
    tier: 'artifact',
    desc: '生命 +580、每秒回血 +6%、開戰護盾 +220',
    stats: { flatHp: 580, regenPctPerSec: 0.06, startShield: 220 },
  },
  {
    id: 'kusanagi_edge',
    name: '天叢雲神刃',
    tier: 'artifact',
    desc: '攻擊 +48、攻速 +35%、暴擊 +28%',
    stats: { flatAtk: 48, attackSpeedPct: 0.35, critChance: 0.28 },
  },
  {
    id: 'hermes_sandals',
    name: '赫爾墨斯飛鞋',
    tier: 'artifact',
    desc: '攻速 +55%、閃避 +26%、開戰魔力 +20',
    stats: { attackSpeedPct: 0.55, dodgeBonus: 0.26, startMana: 20 },
  },
  {
    id: 'gorgon_bulwark',
    name: '美杜莎之盾',
    tier: 'artifact',
    desc: '生命 +480、護甲 +38、開戰護盾 +320',
    stats: { flatHp: 480, flatArmor: 38, startShield: 320 },
  },
  {
    id: 'tiamat_scale',
    name: '提亞馬特龍鱗',
    tier: 'artifact',
    desc: '生命 +620、護甲 +30、減傷 +18%',
    stats: { flatHp: 620, flatArmor: 30, damageReductionPct: 0.18 },
  },
  {
    id: 'apollo_lyre',
    name: '阿波羅金豎琴',
    tier: 'artifact',
    desc: '開戰魔力 +50、每秒回魔 +10、技能威力 +35%',
    stats: { startMana: 50, manaPerSec: 10, skillPowerPct: 0.35 },
  },
  {
    id: 'uruk_signet',
    name: '烏魯克王印',
    tier: 'artifact',
    desc: '生命 +320、攻擊 +40、技能威力 +35%',
    stats: { flatHp: 320, flatAtk: 40, skillPowerPct: 0.35 },
  },
  {
    id: 'eclipse_astrolabe',
    name: '星曆日蝕輪',
    tier: 'artifact',
    desc: '技能威力 +52%、暴擊 +25%、每秒回魔 +6',
    stats: { skillPowerPct: 0.52, critChance: 0.25, manaPerSec: 6 },
  },
  {
    id: 'druid_oakstaff',
    name: '德魯伊聖橡杖',
    tier: 'artifact',
    desc: '生命 +380、每秒回血 +5%、技能威力 +30%',
    stats: { flatHp: 380, regenPctPerSec: 0.05, skillPowerPct: 0.3 },
  },
  {
    id: 'valkyrie_pinions',
    name: '女武神榮耀翼',
    tier: 'artifact',
    desc: '攻擊 +44、攻速 +32%、吸血 +24%',
    stats: { flatAtk: 44, attackSpeedPct: 0.32, lifestealPct: 0.24 },
  },
  {
    id: 'styx_lantern',
    name: '冥河渡魂燈',
    tier: 'artifact',
    desc: '生命 +360、護甲 +24、開戰魔力 +40、減傷 +12%',
    stats: { flatHp: 360, flatArmor: 24, startMana: 40, damageReductionPct: 0.12 },
  },
  {
    id: 'frost_giant_axe',
    name: '霜巨人戰斧',
    tier: 'artifact',
    desc: '生命 +350、攻擊 +60、破防 +35%',
    stats: { flatHp: 350, flatAtk: 60, armorPenPct: 0.35 },
  },
  {
    id: 'avalon_grail',
    name: '阿瓦隆聖杯',
    tier: 'artifact',
    desc: '生命 +440、開戰護盾 +460、每秒回血 +4%',
    stats: { flatHp: 440, startShield: 460, regenPctPerSec: 0.04 },
  },
  {
    id: 'solar_barque_sail',
    name: '太陽船金帆',
    tier: 'artifact',
    desc: '攻速 +60%、暴擊 +22%、閃避 +14%',
    stats: { attackSpeedPct: 0.6, critChance: 0.22, dodgeBonus: 0.14 },
  },
  {
    id: 'yggdrasil_bough',
    name: '世界樹枝條',
    tier: 'artifact',
    desc: '生命 +400、每秒回魔 +9、每秒回血 +4.5%',
    stats: { flatHp: 400, manaPerSec: 9, regenPctPerSec: 0.045 },
  },
  {
    id: 'primordial_core',
    name: '創世混沌核',
    tier: 'artifact',
    desc: '生命 +450、攻擊 +50、技能威力 +45%、全能吸血 +18%',
    stats: { flatHp: 450, flatAtk: 50, skillPowerPct: 0.45, lifestealPct: 0.18 },
  },
]);

export const ALL_RELICS = Object.freeze([...RELICS, ...MYTHIC_ARTIFACTS]);

export const RELIC_MAP = Object.freeze(
  Object.fromEntries(ALL_RELICS.map((r) => [r.id, r]))
);

export function makeRecipeKey(matA, matB) {
  return [matA, matB].sort().join('+');
}

export const RECIPE_MAP = Object.freeze(
  Object.fromEntries(
    RELICS.filter((r) => Array.isArray(r.recipe) && r.recipe.length === 2).map((r) => [
      makeRecipeKey(r.recipe[0], r.recipe[1]),
      r,
    ])
  )
);

export function findRelicByMaterials(matA, matB) {
  return RECIPE_MAP[makeRecipeKey(matA, matB)] ?? null;
}

export function rollMythicArtifact(rng = Math.random) {
  return MYTHIC_ARTIFACTS[Math.floor(rng() * MYTHIC_ARTIFACTS.length)] ?? MYTHIC_ARTIFACTS[0];
}

export function getItemById(itemId) {
  return RELIC_MAP[itemId] ?? MATERIALS[itemId] ?? null;
}
