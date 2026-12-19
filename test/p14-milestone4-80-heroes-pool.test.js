import test from 'node:test';
import assert from 'node:assert/strict';
import { HEROES, getHeroById } from '../src/data/heroes.js';
import { createInitialGameState } from '../src/engine/economy.js';

test('Milestone 4: Pool Mode supports 6-Pantheon Rotation (48 active heroes) and 80-Hero All-Out Brawl', () => {
  assert.equal(HEROES.length, 80);

  const rotState = createInitialGameState({ poolMode: 'rotation', rng: () => 0.25 });
  assert.equal(rotState.activePantheons.length, 6);
  const activeCount = Object.values(rotState.pool).filter((n) => n > 0).length;
  assert.equal(activeCount, 48);
  for (const offer of rotState.shop) {
    const h = getHeroById(offer.heroId);
    assert.ok(rotState.activePantheons.includes(h.pantheon), 'Rotated shop must only roll active pantheons');
  }

  const allState = createInitialGameState({ poolMode: 'all', rng: () => 0.25 });
  assert.equal(allState.activePantheons.length, 10);
  const allActiveCount = Object.values(allState.pool).filter((n) => n > 0).length;
  assert.equal(allActiveCount, 80);
});
