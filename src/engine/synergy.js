/**
 * 神裔共鳴計算引擎（4 大神系 × 4 大職階）
 * 規則：同名英雄重複上場只計 1 次共鳴人數
 */

import { getHeroById } from '../data/heroes.js';
import { getItemById } from '../data/relics.js';
import { PANTHEON_SYNERGIES, ROLE_SYNERGIES } from '../data/synergies.js';

function resolveActiveTier(def, count) {
  let activeTier = null;
  let tierIndex = 0;
  for (let i = 0; i < def.tiers.length; i += 1) {
    if (count >= def.tiers[i].count) {
      activeTier = def.tiers[i];
      tierIndex = i + 1;
    }
  }
  return { activeTier, tierIndex };
}

/**
 * @param {Array<{heroId: string}>} boardUnits
 */
export function calculateSynergies(boardUnits) {
  const uniqueHeroIds = new Set();
  const pantheonCounts = {};
  const roleCounts = {};

  for (const unit of boardUnits) {
    if (!unit?.heroId) continue;
    const hero = getHeroById(unit.heroId);
    if (!hero) continue;

    if (!uniqueHeroIds.has(hero.id)) {
      uniqueHeroIds.add(hero.id);
      pantheonCounts[hero.pantheon] = (pantheonCounts[hero.pantheon] ?? 0) + 1;
      roleCounts[hero.role] = (roleCounts[hero.role] ?? 0) + 1;
    }

    // 轉職紋章（Emblem）：額外提供對應職階／神系共鳴 +1
    const equipped = Array.isArray(unit.items) ? unit.items : [];
    for (const itemId of equipped) {
      const item = getItemById(itemId);
      if (!item) continue;
      if (item.grantRole) {
        roleCounts[item.grantRole] = (roleCounts[item.grantRole] ?? 0) + 1;
      }
      if (item.grantPantheon) {
        pantheonCounts[item.grantPantheon] = (pantheonCounts[item.grantPantheon] ?? 0) + 1;
      }
    }
  }

  const pantheons = {};
  for (const [id, def] of Object.entries(PANTHEON_SYNERGIES)) {
    const count = pantheonCounts[id] ?? 0;
    const { activeTier, tierIndex } = resolveActiveTier(def, count);
    pantheons[id] = {
      id,
      name: def.name,
      count,
      tierIndex,
      activeTier,
    };
  }

  const roles = {};
  for (const [id, def] of Object.entries(ROLE_SYNERGIES)) {
    const count = roleCounts[id] ?? 0;
    const { activeTier, tierIndex } = resolveActiveTier(def, count);
    roles[id] = {
      id,
      name: def.name,
      count,
      tierIndex,
      activeTier,
    };
  }

  return {
    uniqueHeroCount: uniqueHeroIds.size,
    pantheons,
    roles,
  };
}
