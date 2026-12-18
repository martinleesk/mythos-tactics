import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialGameState,
  shouldTriggerCarousel,
  generateCarouselOffers,
  claimCarouselOffer,
} from '../src/engine/index.js';
import { TACTICIANS, getTacticianById } from '../src/data/tacticians.js';

test('Sprint 1: Pantheon Draft Carousel triggers on stages 1, 4, 7 and generates 6 hero+material offers', () => {
  assert.equal(shouldTriggerCarousel(1, []), true);
  assert.equal(shouldTriggerCarousel(1, [1]), false);
  assert.equal(shouldTriggerCarousel(2, [1]), false);
  assert.equal(shouldTriggerCarousel(4, [1]), true);
  assert.equal(shouldTriggerCarousel(7, [1, 4]), true);

  const offers1 = generateCarouselOffers(1, () => 0.25);
  assert.equal(offers1.length, 6);
  assert.ok(offers1.every((o) => o.cost <= 2 && o.heroId && o.materialId));

  const offers7 = generateCarouselOffers(7, () => 0.5);
  assert.equal(offers7.length, 6);
  assert.ok(offers7.every((o) => o.cost >= 3 && o.heroId && o.materialId));
});

test('Sprint 1: claimCarouselOffer adds hero + material and triggers 3-of-a-kind auto star-up', () => {
  const state = createInitialGameState();
  const offer = generateCarouselOffers(1, () => 0.1)[0];

  const r1 = claimCarouselOffer(state, offer);
  assert.equal(r1.ok, true);
  assert.equal(state.materials.includes(offer.materialId), true);
  assert.equal(state.bench.filter(Boolean).length, 1);

  // Claim 2 more copies of the same hero -> auto-merges into 2-star!
  claimCarouselOffer(state, offer);
  const r3 = claimCarouselOffer(state, offer);
  assert.equal(r3.upgrades.length, 1);
  assert.equal(r3.upgrades[0].newStar, 2);
});

test('Sprint 1: Spirit Guardian Tacticians roster has 8 unique original companions', () => {
  assert.equal(TACTICIANS.length, 8);
  const ids = new Set(TACTICIANS.map((t) => t.id));
  assert.equal(ids.size, 8);
  assert.equal(getTacticianById('moon_fox').name, '幽月星狐');
  assert.equal(getTacticianById('moon_rabbit').id, 'moon_fox');
  assert.equal(getTacticianById('unknown').id, 'flame_hero');
});
