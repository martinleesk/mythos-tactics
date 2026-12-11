import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSynergies } from '../src/engine/synergy.js';

test('duplicate heroes on board count only once toward synergies', () => {
  const result = calculateSynergies([
    { heroId: 'nezha' },
    { heroId: 'nezha' },
  ]);

  assert.equal(result.uniqueHeroCount, 1);
  assert.equal(result.pantheons.eastern.count, 1);
  assert.equal(result.pantheons.eastern.activeTier, null);
  assert.equal(result.roles.vanguard.count, 1);
});

test('2-piece pantheon and role synergies activate simultaneously', () => {
  const result = calculateSynergies([
    { heroId: 'nezha' },      // eastern + vanguard
    { heroId: 'sun_wukong' }, // eastern + vanguard
    { heroId: 'athena' },     // greek + guardian
    { heroId: 'poseidon' },   // greek + guardian
  ]);

  assert.equal(result.uniqueHeroCount, 4);
  assert.equal(result.pantheons.eastern.tierIndex, 1);
  assert.equal(result.pantheons.greek.tierIndex, 1);
  assert.equal(result.roles.vanguard.tierIndex, 1);
  assert.equal(result.roles.guardian.tierIndex, 1);
  assert.equal(result.pantheons.norse.activeTier, null);
});
