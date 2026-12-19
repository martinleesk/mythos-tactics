/**
 * 神諭賜福（Oracle Blessing）純邏輯引擎
 * 禁止存取 DOM 或 Three.js
 */

import { BLESSINGS, BLESSING_TRIGGER_STAGES, getBlessingById } from '../data/blessings.js';
import { getCharmById } from '../data/charms.js';
import { getTacticianById } from '../data/tacticians.js';
import { getWorldEventById } from '../data/worldEvents.js';
import { rollMythicArtifact } from '../data/relics.js';
import { addXp } from './economy.js';
import { grantRandomMaterial } from './relics.js';

export function shouldTriggerBlessing(round, alreadyTriggeredStages = []) {
  return BLESSING_TRIGGER_STAGES.includes(round) && !alreadyTriggeredStages.includes(round);
}

export function rollBlessingChoices(ownedBlessingIds = [], { count = 3, rng = Math.random } = {}) {
  const owned = new Set(ownedBlessingIds);
  const pool = BLESSINGS.filter((b) => !owned.has(b.id));
  const copy = [...pool];
  const picks = [];

  while (picks.length < count && copy.length > 0) {
    const idx = Math.floor(rng() * copy.length);
    picks.push(copy.splice(idx, 1)[0]);
  }
  return picks;
}

/**
 * 單格免費刷新神諭賜福（每格獨立重抽一次）
 */
export function rerollSingleBlessing(currentChoices, slotIndex, ownedBlessingIds = [], { rng = Math.random } = {}) {
  if (!Array.isArray(currentChoices) || slotIndex < 0 || slotIndex >= currentChoices.length) {
    return { ok: false, reason: 'INVALID_SLOT' };
  }
  const target = currentChoices[slotIndex];
  const excluded = new Set([...ownedBlessingIds, ...currentChoices.map((c) => c.id)]);
  const sameTier = BLESSINGS.filter((b) => !excluded.has(b.id) && b.tier === target?.tier);
  const pool = sameTier.length > 0 ? sameTier : BLESSINGS.filter((b) => !excluded.has(b.id));
  if (pool.length === 0) {
    return { ok: false, reason: 'NO_CANDIDATE' };
  }
  const replacement = pool[Math.floor(rng() * pool.length)];
  const nextChoices = [...currentChoices];
  nextChoices[slotIndex] = replacement;
  return { ok: true, replacement, choices: nextChoices };
}

export function aggregateBlessingModifiers(blessingIds = [], { tacticianId = null, worldEventId = null, charmId = null } = {}) {
  const mods = {
    altarMultiplier: 1,
    freeRerollPerRound: 0,
    goldPerRound: 0,
    interestCapBonus: 0,
    bonusBoardCap: 0,
    teamDodgeBonus: 0,
    teamStartShield: 0,
    teamAttackSpeedPct: 0,
    teamLifestealPct: 0,
    teamMaxHpPct: 0,
    teamRegenPctPerSec: 0,
    teamStartMana: 0,
    teamManaPerSec: 0,
    teamSkillPowerPct: 0,
    teamCritChance: 0,
    teamAtkPct: 0,
    teamArmorPenPct: 0,
    teamDamageReductionPct: 0,
    highStarAtkPct: 0,
    highStarHpPct: 0,
    pantheonAtkBonus: {},
  };

  const applyEffectObj = (e) => {
    if (!e) return;
    if (e.altarMultiplier) mods.altarMultiplier *= e.altarMultiplier;
    if (e.freeRerollPerRound) mods.freeRerollPerRound += e.freeRerollPerRound;
    if (e.goldPerRound) mods.goldPerRound += e.goldPerRound;
    if (e.interestCapBonus) mods.interestCapBonus += e.interestCapBonus;
    if (e.bonusBoardCap) mods.bonusBoardCap += e.bonusBoardCap;
    if (e.teamDodgeBonus) mods.teamDodgeBonus += e.teamDodgeBonus;
    if (e.teamStartShield) mods.teamStartShield += e.teamStartShield;
    if (e.teamAttackSpeedPct) mods.teamAttackSpeedPct += e.teamAttackSpeedPct;
    if (e.teamLifestealPct) mods.teamLifestealPct += e.teamLifestealPct;
    if (e.teamMaxHpPct) mods.teamMaxHpPct += e.teamMaxHpPct;
    if (e.teamRegenPctPerSec) mods.teamRegenPctPerSec += e.teamRegenPctPerSec;
    if (e.teamStartMana) mods.teamStartMana += e.teamStartMana;
    if (e.teamManaPerSec) mods.teamManaPerSec += e.teamManaPerSec;
    if (e.teamSkillPowerPct) mods.teamSkillPowerPct += e.teamSkillPowerPct;
    if (e.teamCritChance) mods.teamCritChance += e.teamCritChance;
    if (e.teamAtkPct) mods.teamAtkPct += e.teamAtkPct;
    if (e.teamArmorPenPct) mods.teamArmorPenPct += e.teamArmorPenPct;
    if (e.teamDamageReductionPct) mods.teamDamageReductionPct += e.teamDamageReductionPct;
    if (e.highStarAtkPct) mods.highStarAtkPct += e.highStarAtkPct;
    if (e.highStarHpPct) mods.highStarHpPct += e.highStarHpPct;
    if (e.pantheonAtkBonus) {
      for (const [p, val] of Object.entries(e.pantheonAtkBonus)) {
        mods.pantheonAtkBonus[p] = (mods.pantheonAtkBonus[p] ?? 0) + val;
      }
    }
  };

  for (const id of blessingIds) {
    const b = getBlessingById(id);
    applyEffectObj(b?.effect);
  }
  if (tacticianId) {
    applyEffectObj(getTacticianById(tacticianId)?.perk);
  }
  if (worldEventId) {
    applyEffectObj(getWorldEventById(worldEventId)?.effect);
  }
  if (charmId) {
    applyEffectObj(getCharmById(charmId)?.effect);
  }

  return mods;
}

export function applyBlessingToState(state, blessingId, { rng = Math.random } = {}) {
  const blessing = getBlessingById(blessingId);
  if (!blessing) return { ok: false, reason: 'UNKNOWN_BLESSING' };

  if (!Array.isArray(state.blessings)) state.blessings = [];
  if (state.blessings.includes(blessingId)) {
    return { ok: false, reason: 'ALREADY_OWNED' };
  }

  state.blessings.push(blessingId);
  const e = blessing.effect ?? {};

  if (e.instantGold) state.gold += e.instantGold;
  if (e.instantXp) addXp(state, e.instantXp);
  if (e.healPlayerHp) state.playerHp = Math.min(100, state.playerHp + e.healPlayerHp);
  if (e.bonusBoardCap) state.bonusBoardCap = (state.bonusBoardCap ?? 0) + e.bonusBoardCap;
  if (e.interestCapBonus) state.interestCap = (state.interestCap ?? 5) + e.interestCapBonus;
  if (e.freeRerollPerRound) state.freeRerolls = (state.freeRerolls ?? 0) + e.freeRerollPerRound;
  if (e.grantMaterials) {
    for (let i = 0; i < e.grantMaterials; i += 1) {
      grantRandomMaterial(state, { rng });
    }
  }
  if (e.grantMythicArtifact) {
    if (!Array.isArray(state.relics)) state.relics = [];
    for (let i = 0; i < e.grantMythicArtifact; i += 1) {
      const art = rollMythicArtifact(rng);
      if (art) state.relics.push(art.id);
    }
  }

  return { ok: true, blessing };
}
