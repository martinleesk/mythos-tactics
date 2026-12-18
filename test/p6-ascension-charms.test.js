import test from 'node:test';
import assert from 'node:assert/strict';
import { TACTICAL_CHARMS, getCharmById } from '../src/data/charms.js';
import {
  ascendBoardUnit,
  buyShopCharm,
  createInitialGameState,
  settleRoundEconomy,
} from '../src/engine/economy.js';
import { createCombatSession } from '../src/engine/combat.js';

test('Phase2-1: Shop Tactical Charms purchase applies instant & combat buffs and refreshes next round', () => {
  assert.equal(TACTICAL_CHARMS.length, 6);
  const state = createInitialGameState({ rng: () => 0.1 });
  state.gold = 20;
  state.shopCharm = getCharmById('charm_war_horn');

  const res = buyShopCharm(state);
  assert.equal(res.ok, true);
  assert.equal(state.activeCharmId, 'charm_war_horn');
  assert.equal(state.shopCharm, null);
  assert.equal(state.gold, 18);

  // Combat session receives +22% ATK from charm_war_horn
  const baseSession = createCombatSession({
    playerUnits: [{ instanceId: 1, heroId: 'nezha', star: 1, row: 4, col: 2 }],
    enemyUnits: [{ heroId: 'nezha', star: 1, row: 1, col: 2 }],
    rng: () => 0.5,
  });
  const charmSession = createCombatSession({
    playerUnits: [{ instanceId: 1, heroId: 'nezha', star: 1, row: 4, col: 2 }],
    enemyUnits: [{ heroId: 'nezha', star: 1, row: 1, col: 2 }],
    activeCharmId: 'charm_war_horn',
    rng: () => 0.5,
  });
  assert.ok(charmSession.pUnits[0].atk > baseSession.pUnits[0].atk);

  // Next round clears activeCharmId and rolls a fresh shopCharm
  settleRoundEconomy(state, { won: true, rng: () => 0.5 });
  assert.equal(state.activeCharmId, null);
  assert.ok(state.shopCharm && state.shopCharm.id);
});

test('Phase2-1: Mythic Ascension upgrades 1 board unit permanently into Demigod form (once per match)', () => {
  const state = createInitialGameState();
  state.board.push({ instanceId: 77, heroId: 'pangu', star: 2, row: 4, col: 2 });

  const baseSession = createCombatSession({
    playerUnits: [{ instanceId: 77, heroId: 'pangu', star: 2, row: 4, col: 2 }],
    enemyUnits: [{ heroId: 'orochi', star: 2, row: 1, col: 2 }],
    rng: () => 0.5,
  });

  const asc = ascendBoardUnit(state, 77);
  assert.equal(asc.ok, true);
  assert.equal(state.board[0].ascended, true);
  assert.equal(state.ascensionAvailable, false);

  // Second ascension attempt blocked
  const asc2 = ascendBoardUnit(state, 77);
  assert.equal(asc2.ok, false);

  const ascSession = createCombatSession({
    playerUnits: state.board,
    enemyUnits: [{ heroId: 'orochi', star: 2, row: 1, col: 2 }],
    rng: () => 0.5,
  });
  assert.ok(ascSession.pUnits[0].maxHp > baseSession.pUnits[0].maxHp * 1.3);
  assert.ok(ascSession.pUnits[0].atk > baseSession.pUnits[0].atk * 1.25);
  assert.ok(ascSession.pUnits[0].shield >= 200);
});
