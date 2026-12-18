/**
 * 神器鍛造（Relic Forge）純邏輯引擎：神材掉落、兩兩鍛造合成、英雄穿戴（每名上限 3 件）
 * 禁止存取 DOM 或 Three.js
 */

import { findRelicByMaterials, MATERIAL_IDS, MATERIALS, RELIC_MAP } from '../data/relics.js';

export const MAX_ITEMS_PER_HERO = 3;

export function grantRandomMaterial(state, { rng = Math.random } = {}) {
  if (!Array.isArray(state.materials)) state.materials = [];
  const matId = MATERIAL_IDS[Math.floor(rng() * MATERIAL_IDS.length)];
  state.materials.push(matId);
  return MATERIALS[matId];
}

export function forgeRelic(state, indexA, indexB) {
  if (!Array.isArray(state.materials)) state.materials = [];
  if (!Array.isArray(state.relics)) state.relics = [];

  if (
    indexA === indexB ||
    indexA < 0 || indexB < 0 ||
    indexA >= state.materials.length || indexB >= state.materials.length
  ) {
    return { ok: false, reason: 'INVALID_MATERIAL_INDEX' };
  }

  const matA = state.materials[indexA];
  const matB = state.materials[indexB];
  const relic = findRelicByMaterials(matA, matB);
  if (!relic) {
    return { ok: false, reason: 'NO_RECIPE' };
  }

  // 從較大索引先移除，避免偏移
  const [high, low] = indexA > indexB ? [indexA, indexB] : [indexB, indexA];
  state.materials.splice(high, 1);
  state.materials.splice(low, 1);
  state.relics.push(relic.id);

  return { ok: true, relic };
}

function findOwnedUnit(state, instanceId) {
  const onBoard = state.board.find((u) => u.instanceId === instanceId);
  if (onBoard) return onBoard;
  return state.bench.find((u) => u && u.instanceId === instanceId) ?? null;
}

export function equipRelicToUnit(state, relicIndex, instanceId) {
  if (!Array.isArray(state.relics)) state.relics = [];
  if (relicIndex < 0 || relicIndex >= state.relics.length) {
    return { ok: false, reason: 'INVALID_RELIC_INDEX' };
  }
  const unit = findOwnedUnit(state, instanceId);
  if (!unit) {
    return { ok: false, reason: 'UNIT_NOT_FOUND' };
  }
  if (!Array.isArray(unit.items)) unit.items = [];
  if (unit.items.length >= MAX_ITEMS_PER_HERO) {
    return { ok: false, reason: 'UNIT_ITEMS_FULL' };
  }

  const [relicId] = state.relics.splice(relicIndex, 1);
  unit.items.push(relicId);
  return { ok: true, relic: RELIC_MAP[relicId], unit };
}

/**
 * 場邊直接拖曳／快裝基礎神材到英雄身上：
 * - 若英雄身上已持有 1 件基礎神材 → 即刻二合一自動鍛造成對應神話神器！
 * - 否則直接裝備該基礎神材（立刻生效基礎屬性）
 */
export function equipMaterialToUnit(state, materialIndex, instanceId) {
  if (!Array.isArray(state.materials)) state.materials = [];
  if (materialIndex < 0 || materialIndex >= state.materials.length) {
    return { ok: false, reason: 'INVALID_MATERIAL_INDEX' };
  }
  const unit = findOwnedUnit(state, instanceId);
  if (!unit) {
    return { ok: false, reason: 'UNIT_NOT_FOUND' };
  }
  if (!Array.isArray(unit.items)) unit.items = [];

  const incomingMatId = state.materials[materialIndex];
  const existingMatSlot = unit.items.findIndex((id) => Boolean(MATERIALS[id]));

  if (existingMatSlot !== -1) {
    const existingMatId = unit.items[existingMatSlot];
    const forged = findRelicByMaterials(existingMatId, incomingMatId);
    if (forged) {
      state.materials.splice(materialIndex, 1);
      unit.items[existingMatSlot] = forged.id;
      return { ok: true, forged: true, relic: forged, unit };
    }
  }

  if (unit.items.length >= MAX_ITEMS_PER_HERO) {
    return { ok: false, reason: 'UNIT_ITEMS_FULL' };
  }

  state.materials.splice(materialIndex, 1);
  unit.items.push(incomingMatId);
  return { ok: true, forged: false, material: MATERIALS[incomingMatId], unit };
}

/**
 * 裝備拆卸器（Magnetic Remover）：消耗 1 個拆卸器，無損拆下英雄身上全部裝備並退回倉庫
 */
export function unequipAllItemsFromUnit(state, instanceId) {
  const removers = state.removers ?? 0;
  if (removers <= 0) {
    return { ok: false, reason: 'NO_REMOVER' };
  }
  const unit = findOwnedUnit(state, instanceId);
  if (!unit) {
    return { ok: false, reason: 'UNIT_NOT_FOUND' };
  }
  if (!Array.isArray(unit.items) || unit.items.length === 0) {
    return { ok: false, reason: 'NO_ITEMS' };
  }
  if (!Array.isArray(state.materials)) state.materials = [];
  if (!Array.isArray(state.relics)) state.relics = [];

  const removed = [...unit.items];
  for (const itemId of removed) {
    if (MATERIALS[itemId]) state.materials.push(itemId);
    else if (RELIC_MAP[itemId]) state.relics.push(itemId);
  }
  unit.items = [];
  state.removers = removers - 1;

  return {
    ok: true,
    removedCount: removed.length,
    removersLeft: state.removers,
    unit,
  };
}
