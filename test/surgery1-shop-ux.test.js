import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialGameState,
  getShopOddsForLevel,
  getUpgradeHint,
  settleRoundEconomy,
  toggleShopLock,
} from '../src/engine/index.js';

test('Surgery 1: shop lock preserves current shop offers for one round and auto-unlocks', () => {
  const state = createInitialGameState({ rng: () => 0.2 });
  const beforeShop = state.shop.map((o) => o.heroId);

  assert.equal(toggleShopLock(state), true);
  settleRoundEconomy(state, { won: true, rng: () => 0.9 });
  assert.deepEqual(state.shop.map((o) => o.heroId), beforeShop);
  assert.equal(state.shopLocked, false);
});

test('Surgery 1: getShopOddsForLevel and getUpgradeHint return accurate probabilities and 2★/3★ upgrade hints', () => {
  const odds2 = getShopOddsForLevel(2);
  assert.equal(odds2[1], 0.75);
  assert.equal(odds2[2], 0.25);

  const state = createInitialGameState();
  assert.equal(getUpgradeHint(state, 'sun_wukong'), 0);

  state.bench[0] = { instanceId: 'u1', heroId: 'sun_wukong', star: 1, items: [] };
  assert.equal(getUpgradeHint(state, 'sun_wukong'), 1);

  state.bench[1] = { instanceId: 'u2', heroId: 'sun_wukong', star: 1, items: [] };
  assert.equal(getUpgradeHint(state, 'sun_wukong'), 2);

  state.board.push({ instanceId: 'u3', heroId: 'sun_wukong', star: 2, row: 3, col: 2, items: [] });
  state.board.push({ instanceId: 'u4', heroId: 'sun_wukong', star: 2, row: 3, col: 3, items: [] });
  assert.equal(getUpgradeHint(state, 'sun_wukong'), 3);
});
