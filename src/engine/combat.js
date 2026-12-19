/**
 * 確定性 6×6 六角格自動戰鬥模擬引擎（支援即時步進與離線快速模擬）
 * 純邏輯模組：不依賴 DOM 或 Three.js，可注入 rng 進行 100% 重現測試
 */

import { getHeroById, STAR_MULTIPLIERS } from '../data/heroes.js';
import { getItemById } from '../data/relics.js';
import { aggregateBlessingModifiers } from './blessings.js';
import { calculateSynergies } from './synergy.js';
import { findNextStep, hexDistance, hexKey } from './hex.js';

export const TICK_SEC = 0.1;
export const OVERTIME_START_SEC = 30;
export const MAX_COMBAT_SECONDS = 45;
const MOVE_COOLDOWN_SEC = 0.45;

function buildCombatUnit(raw, side, index, synergies, altarByKey, blessingMods = null) {
  const hero = getHeroById(raw.heroId);
  if (!hero) {
    throw new Error(`Unknown heroId: ${raw.heroId}`);
  }
  const star = raw.star ?? 1;
  const mult = STAR_MULTIPLIERS[star] ?? STAR_MULTIPLIERS[1];

  const pantheonTier = synergies.pantheons[hero.pantheon]?.activeTier ?? null;
  const roleTier = synergies.roles[hero.role]?.activeTier ?? null;
  const altar = altarByKey.get(hexKey(raw.row, raw.col)) ?? null;

  let maxHp = Math.round(hero.maxHp * mult.hp * (raw.bossHpMult ?? 1) * (raw.ascended ? 1.35 : 1));
  let atk = Math.round(hero.atk * mult.atk * (raw.bossAtkMult ?? 1) * (raw.ascended ? 1.28 : 1));
  let armor = hero.armor + (raw.ascended ? 15 : 0);
  let attackSpeed = hero.attackSpeed * (raw.ascended ? 1.15 : 1);
  let dodge = 0;
  let critChance = 0.05;
  let damageReductionPct = 0;
  let armorPenPct = 0;
  let shield = raw.ascended ? 200 : 0;
  let mana = Math.min(hero.maxMana, hero.startMana + (raw.ascended ? 20 : 0));
  let skillPowerPct = 0;
  let manaPerSec = 0;
  let regenMaxHpPctPerSec = 0;
  let extraLifestealPct = 0;

  // 職階共鳴加成
  if (roleTier) {
    if (hero.role === 'guardian') {
      shield += roleTier.flatShield;
      damageReductionPct += roleTier.damageReductionPct;
    } else if (hero.role === 'vanguard') {
      atk = Math.round(atk * (1 + roleTier.atkPct));
      armorPenPct += roleTier.armorPenPct;
    } else if (hero.role === 'oracle') {
      manaPerSec += roleTier.manaPerSec;
      skillPowerPct += roleTier.skillPowerPct;
    } else if (hero.role === 'marksman') {
      attackSpeed *= 1 + roleTier.attackSpeedPct;
      critChance += roleTier.critChance;
    }
  }

  // 神系開戰加成（奧林匹斯金色神盾、高天原劍氣破防與結界增幅）
  const greekTier = synergies.pantheons.greek?.activeTier ?? null;
  if (greekTier) {
    shield += Math.round(maxHp * greekTier.startShieldPct);
  }
  const japaneseTier = synergies.pantheons.japanese?.activeTier ?? null;
  if (japaneseTier) {
    skillPowerPct += japaneseTier.teamSkillPowerPct;
    if (hero.pantheon === 'japanese') {
      armorPenPct += japaneseTier.armorPenPct;
    }
  }
  const babylonTier = synergies.pantheons.babylon?.activeTier ?? null;
  if (babylonTier) {
    atk = Math.round(atk * (1 + babylonTier.teamDamageBonusPct));
    skillPowerPct += babylonTier.teamDamageBonusPct;
  }
  const celticTier = synergies.pantheons.celtic?.activeTier ?? null;
  if (celticTier) {
    regenMaxHpPctPerSec += celticTier.teamRegenPctPerSec;
    critChance += celticTier.teamCritChance;
  }
  const mayaTier = synergies.pantheons.maya?.activeTier ?? null;
  if (mayaTier) {
    mana = Math.min(hero.maxMana, mana + mayaTier.teamStartMana);
    armorPenPct += mayaTier.teamArmorPenPct;
  }
  const avalonTier = synergies.pantheons.avalon?.activeTier ?? null;
  if (avalonTier) {
    shield += avalonTier.teamStartShield;
    damageReductionPct += avalonTier.teamDamageReductionPct;
  }
  const slavicTier = synergies.pantheons.slavic?.activeTier ?? null;
  if (slavicTier) {
    attackSpeed *= 1 + slavicTier.teamAttackSpeedPct;
    atk = Math.round(atk * (1 + slavicTier.teamAtkPct));
  }

  // 神壇靈格開戰加成（支援「神壇倍增」賜福）
  const altarMult = side === 'player' && blessingMods ? blessingMods.altarMultiplier : 1;
  if (altar) {
    if (altar.startManaBonus) mana = Math.min(hero.maxMana, mana + Math.round(altar.startManaBonus * altarMult));
    if (altar.dodgeBonus) dodge += altar.dodgeBonus * altarMult;
    if (altar.atkBonusPct) atk = Math.round(atk * (1 + altar.atkBonusPct * altarMult));
    if (altar.regenMaxHpPctPerSec) regenMaxHpPctPerSec += altar.regenMaxHpPctPerSec * altarMult;
  }

  // 神諭賜福（Oracle Blessing）隊伍加成
  if (side === 'player' && blessingMods) {
    if (blessingMods.teamMaxHpPct) maxHp = Math.round(maxHp * (1 + blessingMods.teamMaxHpPct));
    if (blessingMods.teamAtkPct) atk = Math.round(atk * (1 + blessingMods.teamAtkPct));
    if (blessingMods.pantheonAtkBonus[hero.pantheon]) {
      atk = Math.round(atk * (1 + blessingMods.pantheonAtkBonus[hero.pantheon]));
    }
    if (star >= 2) {
      if (blessingMods.highStarHpPct) maxHp = Math.round(maxHp * (1 + blessingMods.highStarHpPct));
      if (blessingMods.highStarAtkPct) atk = Math.round(atk * (1 + blessingMods.highStarAtkPct));
    }
    if (blessingMods.teamStartShield) shield += blessingMods.teamStartShield;
    if (blessingMods.teamStartMana) mana = Math.min(hero.maxMana, mana + blessingMods.teamStartMana);
    if (blessingMods.teamAttackSpeedPct) attackSpeed *= 1 + blessingMods.teamAttackSpeedPct;
    if (blessingMods.teamDodgeBonus) dodge += blessingMods.teamDodgeBonus;
    if (blessingMods.teamCritChance) critChance += blessingMods.teamCritChance;
    if (blessingMods.teamArmorPenPct) armorPenPct += blessingMods.teamArmorPenPct;
    if (blessingMods.teamDamageReductionPct) damageReductionPct += blessingMods.teamDamageReductionPct;
    if (blessingMods.teamManaPerSec) manaPerSec += blessingMods.teamManaPerSec;
    if (blessingMods.teamSkillPowerPct) skillPowerPct += blessingMods.teamSkillPowerPct;
    if (blessingMods.teamRegenPctPerSec) regenMaxHpPctPerSec += blessingMods.teamRegenPctPerSec;
    if (blessingMods.teamLifestealPct) extraLifestealPct += blessingMods.teamLifestealPct;
  }

  // 神器與神材裝備加成（Relic Forge）
  const items = Array.isArray(raw.items) ? raw.items : [];
  for (const itemId of items) {
    const item = getItemById(itemId);
    if (!item?.stats) continue;
    const s = item.stats;
    if (s.flatHp) maxHp += s.flatHp;
    if (s.flatAtk) atk += s.flatAtk;
    if (s.flatArmor) armor += s.flatArmor;
    if (s.startShield) shield += s.startShield;
    if (s.startMana) mana = Math.min(hero.maxMana, mana + s.startMana);
    if (s.attackSpeedPct) attackSpeed *= 1 + s.attackSpeedPct;
    if (s.dodgeBonus) dodge += s.dodgeBonus;
    if (s.critChance) critChance += s.critChance;
    if (s.armorPenPct) armorPenPct += s.armorPenPct;
    if (s.manaPerSec) manaPerSec += s.manaPerSec;
    if (s.skillPowerPct) skillPowerPct += s.skillPowerPct;
    if (s.regenPctPerSec) regenMaxHpPctPerSec += s.regenPctPerSec;
    if (s.lifestealPct) extraLifestealPct += s.lifestealPct;
    if (s.damageReductionPct) damageReductionPct += s.damageReductionPct;
    if (s.allStatsPct) {
      maxHp = Math.round(maxHp * (1 + s.allStatsPct));
      atk = Math.round(atk * (1 + s.allStatsPct));
      armor = Math.round(armor * (1 + s.allStatsPct));
    }
  }

  return {
    id: `${side}_${hero.id}_${index}`,
    heroId: hero.id,
    name: raw.isBossUnit ? `【首領】${hero.name}` : hero.name,
    pantheon: hero.pantheon,
    role: hero.role,
    side,
    star,
    ascended: Boolean(raw.ascended),
    isBossUnit: Boolean(raw.isBossUnit),
    items: [...items],
    row: raw.row,
    col: raw.col,
    maxHp,
    hp: maxHp,
    shield,
    atk,
    armor,
    attackSpeed,
    range: hero.range,
    mana,
    maxMana: hero.maxMana,
    dodge,
    tempDodgeTimer: 0,
    tempDodgeBonus: 0,
    critChance,
    damageReductionPct,
    armorPenPct,
    skillPowerPct,
    manaPerSec,
    regenMaxHpPctPerSec,
    extraLifestealPct,
    slowTimer: 0,
    slowPct: 0,
    burnTimer: 0,
    burnDps: 0,
    attackTimer: 0,
    moveTimer: 0,
    alive: true,
    skill: hero.skill,
    skillMult: mult.skill,
    pantheonTier,
    greekTier,
    altarId: altar?.typeId ?? null,
    stats: {
      damageDealt: 0,
      damageTaken: 0,
      healingDone: 0,
      kills: 0,
      casts: 0,
    },
  };
}

function applyDamage(attacker, target, rawDamage, { isSkill = false, armorPenPct = 0 } = {}) {
  if (!target.alive || rawDamage <= 0) return 0;

  const effectiveArmor = isSkill
    ? target.armor * 0.5
    : target.armor * (1 - Math.min(0.8, armorPenPct));
  const mitigation = 100 / (100 + Math.max(0, effectiveArmor));
  let dmg = rawDamage * mitigation * (1 - Math.min(0.6, target.damageReductionPct));

  // 奧林匹斯共鳴：護盾存在期間增傷
  if (attacker?.greekTier && attacker.shield > 0) {
    dmg *= 1 + attacker.greekTier.shieldedDamagePct;
  }

  dmg = Math.max(1, Math.round(dmg));
  let remaining = dmg;

  if (target.shield > 0) {
    const absorbed = Math.min(target.shield, remaining);
    target.shield -= absorbed;
    remaining -= absorbed;
  }

  target.hp = Math.max(0, target.hp - remaining);
  target.stats.damageTaken += dmg;
  if (attacker) {
    attacker.stats.damageDealt += dmg;
  }

  // 受擊回魔
  target.mana = Math.min(target.maxMana, target.mana + 5);

  if (target.hp <= 0) {
    target.alive = false;
    if (attacker) {
      attacker.stats.kills += 1;
    }
  }

  return dmg;
}

function healUnit(source, target, amount) {
  if (!target.alive || amount <= 0) return 0;
  const before = target.hp;
  target.hp = Math.min(target.maxHp, target.hp + Math.round(amount));
  const healed = target.hp - before;
  if (source) {
    source.stats.healingDone += healed;
  }
  return healed;
}

function findNearestEnemy(unit, enemies) {
  let best = null;
  let bestDist = Infinity;
  for (const e of enemies) {
    if (!e.alive) continue;
    const d = hexDistance(unit, e);
    if (d < bestDist) {
      bestDist = d;
      best = e;
    }
  }
  return best;
}

function castSkill(unit, primaryTarget, allies, enemies, tickEvents, time) {
  unit.mana = 0;
  unit.stats.casts += 1;
  const skill = unit.skill;
  const power = Math.round(skill.power * unit.skillMult * (1 + unit.skillPowerPct));

  if (unit.pantheon === 'eastern' && unit.pantheonTier) {
    unit.tempDodgeBonus = Math.max(unit.tempDodgeBonus, unit.pantheonTier.castDodgeBonus);
    unit.tempDodgeTimer = 2.0;
  }
  if (skill.dodgeBonus) {
    unit.tempDodgeBonus = Math.max(unit.tempDodgeBonus, skill.dodgeBonus);
    unit.tempDodgeTimer = Math.max(unit.tempDodgeTimer, 2.0);
  }

  const livingEnemies = enemies
    .filter((e) => e.alive)
    .sort((a, b) => hexDistance(unit, a) - hexDistance(unit, b));

  const targetIds = [];

  if (skill.type === 'ally_shield') {
    const shieldAmt = Math.round(skill.shield * unit.skillMult);
    const livingAllies = allies
      .filter((a) => a.alive)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)
      .slice(0, skill.targets ?? 2);
    for (const ally of livingAllies) {
      ally.shield += shieldAmt;
      targetIds.push(ally.id);
    }
  } else if (skill.type === 'single_shield') {
    if (primaryTarget?.alive) {
      applyDamage(unit, primaryTarget, power, { isSkill: true });
      targetIds.push(primaryTarget.id);
    }
    unit.shield += Math.round(skill.shield * unit.skillMult);
  } else if (skill.type === 'single_heal') {
    if (primaryTarget?.alive) {
      applyDamage(unit, primaryTarget, power, { isSkill: true });
      targetIds.push(primaryTarget.id);
    }
    healUnit(unit, unit, skill.heal * unit.skillMult);
  } else if (skill.type === 'single_burn') {
    if (primaryTarget?.alive) {
      applyDamage(unit, primaryTarget, power, { isSkill: true });
      primaryTarget.burnDps = Math.max(primaryTarget.burnDps, skill.burnDps * unit.skillMult);
      primaryTarget.burnTimer = 3.0;
      targetIds.push(primaryTarget.id);
    }
  } else if (skill.type === 'aoe_damage' || skill.type === 'aoe_damage_heal') {
    const targets = livingEnemies.slice(0, skill.targets ?? 3);
    for (const target of targets) {
      applyDamage(unit, target, power, { isSkill: true });
      targetIds.push(target.id);
      if (skill.slowPct) {
        target.slowPct = Math.max(target.slowPct, skill.slowPct);
        target.slowTimer = 2.5;
      }
    }
    if (skill.type === 'aoe_damage_heal' && skill.teamHeal) {
      for (const ally of allies) {
        if (ally.alive) healUnit(unit, ally, skill.teamHeal * unit.skillMult);
      }
    }
  }

  tickEvents.push({
    time: Number(time.toFixed(2)),
    type: 'cast',
    unitId: unit.id,
    heroId: unit.heroId,
    pantheon: unit.pantheon,
    skillId: skill.id,
    skillName: skill.name,
    targetIds,
  });
}

/**
 * 建立可逐 tick 推進的戰鬥工作階段（供 3D 即時演出與離線測試共用）
 */
export function createCombatSession({
  playerUnits = [],
  enemyUnits = [],
  altars = [],
  playerBlessings = [],
  tacticianId = null,
  worldEventId = null,
  activeCharmId = null,
  rng = Math.random,
} = {}) {
  const playerSynergies = calculateSynergies(playerUnits);
  const enemySynergies = calculateSynergies(enemyUnits);
  const altarByKey = new Map(altars.map((a) => [hexKey(a.row, a.col), a]));
  const blessingMods = aggregateBlessingModifiers(playerBlessings, { tacticianId, worldEventId, charmId: activeCharmId });

  const pUnits = playerUnits.map((u, idx) =>
    buildCombatUnit(u, 'player', idx, playerSynergies, altarByKey, blessingMods)
  );
  const eUnits = enemyUnits.map((u, idx) =>
    buildCombatUnit(u, 'enemy', idx, enemySynergies, altarByKey, null)
  );

  // 原創「飛升神恩光鏈（Ascension Aura Link）」：
  // 8×7 棋盤上任何已「神格飛升」英雄，開戰自動連結相鄰 1 格隊友，賦予 +15% 攻速＋180 開戰護盾！
  const ascensionLinks = [];
  const initEvents = [];
  for (const team of [pUnits, eUnits]) {
    const ascendedUnits = team.filter((u) => u.ascended);
    for (const src of ascendedUnits) {
      for (const ally of team) {
        if (ally.id === src.id || ally.ascensionLinked) continue;
        if (hexDistance(src, ally) === 1) {
          ally.ascensionLinked = true;
          ally.attackSpeed = Number((ally.attackSpeed * 1.15).toFixed(3));
          ally.shield += 180;
          ascensionLinks.push({ fromId: src.id, toId: ally.id, side: src.side });
          initEvents.push({
            time: 0,
            type: 'ascension_link',
            fromId: src.id,
            toId: ally.id,
            side: src.side,
          });
        }
      }
    }
  }

  const allUnits = [...pUnits, ...eUnits];

  const initialSnapshots = allUnits.map((u) => ({
    id: u.id,
    side: u.side,
    heroId: u.heroId,
    startMana: u.mana,
    startShield: u.shield,
    atk: u.atk,
    dodge: u.dodge,
    altarId: u.altarId,
    ascensionLinked: Boolean(u.ascensionLinked),
  }));

  return {
    pUnits,
    eUnits,
    allUnits,
    playerSynergies,
    enemySynergies,
    ascensionLinks,
    babylonBonusGold: 0,
    initialSnapshots,
    events: [...initEvents],
    elapsed: 0,
    tickCount: 0,
    maxTicks: Math.round(MAX_COMBAT_SECONDS / TICK_SEC),
    overtimeTriggered: false,
    finished: false,
    rng,
  };
}

/**
 * 推進一個固定步長（0.1s）的戰鬥邏輯，回傳該步產生的新事件清單
 */
export function stepCombatTick(session) {
  if (session.finished) return [];

  const alivePlayers = session.pUnits.filter((u) => u.alive);
  const aliveEnemies = session.eUnits.filter((u) => u.alive);
  if (alivePlayers.length === 0 || aliveEnemies.length === 0 || session.tickCount >= session.maxTicks) {
    session.finished = true;
    return [];
  }

  session.tickCount += 1;
  session.elapsed = session.tickCount * TICK_SEC;
  const tickEvents = [];

  // 30 秒狂暴加時賽（神域狂潮：攻速翻倍、回魔暴增、傷害 +35%）
  if (!session.overtimeTriggered && session.elapsed >= OVERTIME_START_SEC) {
    session.overtimeTriggered = true;
    for (const u of session.allUnits) {
      if (!u.alive) continue;
      u.attackSpeed *= 2.0;
      u.manaPerSec += 12;
      u.skillPowerPct += 0.35;
      u.atk = Math.round(u.atk * 1.35);
    }
    tickEvents.push({
      time: Number(session.elapsed.toFixed(2)),
      type: 'overtime',
    });
  }

  for (const unit of session.allUnits) {
    if (!unit.alive) continue;

    const allies = unit.side === 'player' ? session.pUnits : session.eUnits;
    const enemies = unit.side === 'player' ? session.eUnits : session.pUnits;
    const synergies = unit.side === 'player' ? session.playerSynergies : session.enemySynergies;

    if (unit.tempDodgeTimer > 0) {
      unit.tempDodgeTimer = Math.max(0, unit.tempDodgeTimer - TICK_SEC);
      if (unit.tempDodgeTimer === 0) unit.tempDodgeBonus = 0;
    }
    if (unit.slowTimer > 0) {
      unit.slowTimer = Math.max(0, unit.slowTimer - TICK_SEC);
      if (unit.slowTimer === 0) unit.slowPct = 0;
    }
    if (unit.manaPerSec > 0) {
      unit.mana = Math.min(unit.maxMana, unit.mana + unit.manaPerSec * TICK_SEC);
    }
    if (unit.regenMaxHpPctPerSec > 0) {
      healUnit(unit, unit, unit.maxHp * unit.regenMaxHpPctPerSec * TICK_SEC);
    }
    if (unit.burnTimer > 0) {
      unit.burnTimer = Math.max(0, unit.burnTimer - TICK_SEC);
      applyDamage(null, unit, unit.burnDps * TICK_SEC, { isSkill: true });
      if (!unit.alive) continue;
    }

    const target = findNearestEnemy(unit, enemies);
    if (!target) continue;

    if (unit.mana >= unit.maxMana) {
      const beforeKills = unit.stats.kills;
      castSkill(unit, target, allies, enemies, tickEvents, session.elapsed);
      if (unit.stats.kills > beforeKills && synergies.pantheons.egyptian?.activeTier) {
        const healAmt = synergies.pantheons.egyptian.activeTier.onKillTeamHeal;
        for (const a of allies) {
          if (a.alive) healUnit(unit, a, healAmt);
        }
      }
      continue;
    }

    const dist = hexDistance(unit, target);

    if (dist <= unit.range) {
      let effectiveAs = unit.attackSpeed;
      if (unit.pantheon === 'norse' && unit.pantheonTier) {
        const missingPct = 1 - unit.hp / unit.maxHp;
        effectiveAs *= 1 + missingPct * unit.pantheonTier.maxMissingHpAsBonus;
      }
      effectiveAs *= 1 - unit.slowPct;
      const attackInterval = 1 / Math.max(0.25, effectiveAs);

      unit.attackTimer += TICK_SEC;
      if (unit.attackTimer >= attackInterval) {
        unit.attackTimer -= attackInterval;

        const targetDodge = Math.min(0.65, target.dodge + target.tempDodgeBonus);
        if (session.rng() < targetDodge) {
          tickEvents.push({
            time: Number(session.elapsed.toFixed(2)),
            type: 'dodge',
            attackerId: unit.id,
            targetId: target.id,
          });
          continue;
        }

        let rawAtk = unit.atk;
        if (unit.pantheon === 'eastern' && unit.pantheonTier) {
          rawAtk *= 1 + unit.pantheonTier.bonusAttackDamagePct;
        }
        const isCrit = session.rng() < unit.critChance;
        if (isCrit) rawAtk *= 1.5;

        const beforeKills = unit.stats.kills;
        const dealt = applyDamage(unit, target, rawAtk, {
          isSkill: false,
          armorPenPct: unit.armorPenPct,
        });
        unit.mana = Math.min(unit.maxMana, unit.mana + 10);

        tickEvents.push({
          time: Number(session.elapsed.toFixed(2)),
          type: 'attack',
          attackerId: unit.id,
          targetId: target.id,
          damage: dealt,
          crit: isCrit,
          ranged: unit.range > 1,
        });

        // 阿斯嘉特吸血＋賜福／神器吸血
        const totalLifesteal =
          ((unit.pantheon === 'norse' && unit.pantheonTier) ? unit.pantheonTier.lifestealPct : 0) +
          (unit.extraLifestealPct ?? 0);
        if (totalLifesteal > 0 && dealt > 0) {
          healUnit(unit, unit, dealt * totalLifesteal);
        }

        const egyptTier = synergies.pantheons.egyptian?.activeTier ?? null;
        if (egyptTier) {
          if (target.alive) {
            target.burnDps = Math.max(target.burnDps, egyptTier.burnOnAttack);
            target.burnTimer = Math.max(target.burnTimer, 2.0);
          }
          if (unit.stats.kills > beforeKills) {
            for (const a of allies) {
              if (a.alive) healUnit(unit, a, egyptTier.onKillTeamHeal);
            }
          }
        }
      }
    } else {
      unit.moveTimer += TICK_SEC;
      if (unit.moveTimer >= MOVE_COOLDOWN_SEC) {
        unit.moveTimer = 0;
        const occupied = new Set(
          session.allUnits.filter((u) => u.alive && u.id !== unit.id).map((u) => hexKey(u.row, u.col))
        );
        const nextStep = findNextStep(unit, target, occupied, unit.range);
        if (nextStep) {
          unit.row = nextStep.row;
          unit.col = nextStep.col;
        }
      }
    }
  }

  for (const ev of tickEvents) {
    session.events.push(ev);
  }

  const remP = session.pUnits.filter((u) => u.alive).length;
  const remE = session.eUnits.filter((u) => u.alive).length;
  if (remP === 0 || remE === 0 || session.tickCount >= session.maxTicks) {
    session.finished = true;
  }

  return tickEvents;
}

export function getCombatResult(session) {
  const remainingPlayers = session.pUnits.filter((u) => u.alive);
  const remainingEnemies = session.eUnits.filter((u) => u.alive);

  let winner = 'draw';
  if (remainingPlayers.length > 0 && remainingEnemies.length === 0) {
    winner = 'player';
  } else if (remainingEnemies.length > 0 && remainingPlayers.length === 0) {
    winner = 'enemy';
  } else if (remainingPlayers.length !== remainingEnemies.length) {
    winner = remainingPlayers.length > remainingEnemies.length ? 'player' : 'enemy';
  }

  const playerDamageTaken = winner === 'enemy' ? 2 + remainingEnemies.length * 3 : 0;
  const babylonTier = session.playerSynergies?.pantheons?.babylon?.activeTier ?? null;
  const enemiesKilled = session.eUnits.filter((u) => !u.alive).length;
  const babylonBonusGold = babylonTier
    ? Math.min(babylonTier.maxBonusGold, enemiesKilled * babylonTier.bonusGoldOnKill)
    : 0;

  return {
    winner,
    durationSec: Number(session.elapsed.toFixed(2)),
    playerDamageTaken,
    babylonBonusGold,
    remainingPlayers: remainingPlayers.length,
    remainingEnemies: remainingEnemies.length,
    playerSynergies: session.playerSynergies,
    enemySynergies: session.enemySynergies,
    initialSnapshots: session.initialSnapshots,
    events: session.events,
    summary: session.allUnits.map((u) => ({
      id: u.id,
      heroId: u.heroId,
      name: u.name,
      side: u.side,
      star: u.star,
      alive: u.alive,
      hp: u.hp,
      maxHp: u.maxHp,
      ...u.stats,
    })),
  };
}

/**
 * 執行一場完整的自動戰鬥模擬
 */
export function simulateCombat(options = {}) {
  const session = createCombatSession(options);
  while (!session.finished) {
    stepCombatTick(session);
  }
  return getCombatResult(session);
}
