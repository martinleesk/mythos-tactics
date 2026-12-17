import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RANK_TIERS,
  getRankInfo,
  calculateRankDelta,
  applyRankDelta,
} from '../src/engine/index.js';

test('Sprint 3: Mythos Ranked Tiers map LP to 6 tiers accurately', () => {
  assert.equal(RANK_TIERS.length, 6);
  assert.equal(getRankInfo(0).tier.id, 'bronze');
  assert.equal(getRankInfo(120).tier.id, 'silver');
  assert.equal(getRankInfo(300).tier.id, 'gold');
  assert.equal(getRankInfo(500).tier.id, 'emerald');
  assert.equal(getRankInfo(850).tier.id, 'mythic');
  assert.equal(getRankInfo(1250).tier.id, 'godking');
  assert.equal(getRankInfo(1250).progressPct, 100);
});

test('Sprint 3: calculateRankDelta and applyRankDelta handle promotions and 0 LP floor', () => {
  assert.equal(calculateRankDelta({ mode: 'trial', victory: true, stage: 10 }), 65);
  assert.equal(calculateRankDelta({ mode: 'tournament', placement: 1 }), 80);
  assert.equal(calculateRankDelta({ mode: 'tournament', placement: 7 }), -15);

  const promo = applyRankDelta(80, 65);
  assert.equal(promo.promoted, true);
  assert.equal(promo.after.tier.id, 'silver');
  assert.equal(promo.after.lp, 145);

  const floor = applyRankDelta(5, -15);
  assert.equal(floor.after.lp, 0);
  assert.equal(floor.delta, -5);
});
