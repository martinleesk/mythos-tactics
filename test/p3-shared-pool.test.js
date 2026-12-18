import test from 'node:test';
import assert from 'node:assert/strict';
import {
  POOL_COUNTS_BY_COST,
  buyFromShop,
  createChampionPool,
  createInitialGameState,
  generateShopOffers,
  getRemainingPoolCount,
  returnToPool,
  sellUnit,
  takeFromPool,
} from '../src/engine/economy.js';

test('P3: Shared Champion Pool initializes TFT-style finite counts per cost tier', () => {
  const pool = createChampionPool();
  assert.equal(getRemainingPoolCount(pool, 'nezha'), POOL_COUNTS_BY_COST[1]);
  assert.equal(getRemainingPoolCount(pool, 'pangu'), POOL_COUNTS_BY_COST[5]);
  assert.equal(POOL_COUNTS_BY_COST[5], 9);
});

test('P3: Buying deducts from pool, selling returns 1/3/9 copies, and 0-copy heroes never roll in shop', () => {
  const state = createInitialGameState({ rng: () => 0.1 });
  state.gold = 50;
  const offerHeroId = state.shop[0].heroId;
  const before = getRemainingPoolCount(state.pool, offerHeroId);

  const buyRes = buyFromShop(state, 0);
  assert.equal(buyRes.ok, true);
  assert.equal(getRemainingPoolCount(state.pool, offerHeroId), before - 1);

  const unitId = state.bench.find((u) => u && u.heroId === offerHeroId).instanceId;
  const sellRes = sellUnit(state, unitId);
  assert.equal(sellRes.ok, true);
  assert.equal(getRemainingPoolCount(state.pool, offerHeroId), before);

  // Exhaust a 5-cost hero completely -> must never appear in shop offers
  takeFromPool(state.pool, 'pangu', 99);
  assert.equal(getRemainingPoolCount(state.pool, 'pangu'), 0);
  for (let i = 0; i < 10; i += 1) {
    const offers = generateShopOffers(9, () => (i * 0.09) % 1, state.pool);
    assert.ok(offers.every((o) => o.heroId !== 'pangu'));
  }

  // returnToPool caps cleanly at max copies
  returnToPool(state.pool, 'pangu', 999);
  assert.equal(getRemainingPoolCount(state.pool, 'pangu'), POOL_COUNTS_BY_COST[5]);
});
