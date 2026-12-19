import test from 'node:test';
import assert from 'node:assert/strict';
import { HEROES } from '../src/data/heroes.js';
import { findRelicByMaterials } from '../src/data/relics.js';
import { calculateSynergies } from '../src/engine/synergy.js';
import {
  MAX_LEVEL,
  createInitialGameState,
  getEffectiveBoardCap,
  getShopOddsForLevel,
} from '../src/engine/economy.js';

test('P0: 80 heroes span 10 pantheons (8 each) and 4 roles (20 each) with 10 5-cost gods', () => {
  assert.equal(HEROES.length, 80);
  const byPantheon = {};
  const byRole = {};
  const fiveCosts = HEROES.filter((h) => h.cost === 5);
  assert.equal(fiveCosts.length, 10);

  for (const h of HEROES) {
    byPantheon[h.pantheon] = (byPantheon[h.pantheon] ?? 0) + 1;
    byRole[h.role] = (byRole[h.role] ?? 0) + 1;
  }
  for (const p of ['eastern', 'greek', 'norse', 'egyptian', 'japanese', 'babylon', 'celtic', 'maya', 'avalon', 'slavic']) {
    assert.equal(byPantheon[p], 8, `Pantheon ${p} must have 8 heroes`);
  }
  for (const r of ['guardian', 'vanguard', 'oracle', 'marksman']) {
    assert.equal(byRole[r], 20, `Role ${r} must have 20 heroes`);
  }
});

test('P0: Level 9 cap and 5-cost shop odds activate at Lv7/8/9', () => {
  assert.equal(MAX_LEVEL, 9);
  assert.equal(getShopOddsForLevel(6)[5], 0);
  assert.ok(getShopOddsForLevel(7)[5] > 0);
  assert.ok(getShopOddsForLevel(9)[5] > getShopOddsForLevel(8)[5]);
});

test('P0: Mythic Seal crafts 4 Role Emblems & Pantheon Crown (+1 board cap) enabling 6/8 & 8/8 synergies', () => {
  assert.equal(findRelicByMaterials('mythic_seal', 'spirit_jade')?.id, 'emblem_guardian');
  assert.equal(findRelicByMaterials('mythic_seal', 'divine_iron')?.id, 'emblem_vanguard');
  assert.equal(findRelicByMaterials('mythic_seal', 'thunder_crystal')?.id, 'emblem_oracle');
  assert.equal(findRelicByMaterials('mythic_seal', 'sacred_feather')?.id, 'emblem_marksman');
  assert.equal(findRelicByMaterials('mythic_seal', 'mythic_seal')?.id, 'pantheon_crown');

  // 5 natural vanguards + 3 vanguard emblems -> reaches 8/8!
  const board = [
    { heroId: 'nezha', items: [] },
    { heroId: 'sun_wukong', items: [] },
    { heroId: 'thor', items: [] },
    { heroId: 'susanoo', items: [] },
    { heroId: 'pangu', items: [] },
    { heroId: 'athena', items: ['emblem_vanguard', 'emblem_vanguard', 'emblem_vanguard'] },
  ];
  const syn = calculateSynergies(board);
  assert.equal(syn.roles.vanguard.count, 8);
  assert.equal(syn.roles.vanguard.tierIndex, 4);

  // Pantheon Crown grants +1 board cap
  const state = createInitialGameState();
  const baseCap = getEffectiveBoardCap(state);
  state.relics.push('pantheon_crown');
  assert.equal(getEffectiveBoardCap(state), baseCap + 1);
});
