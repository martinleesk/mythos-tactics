import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialGameState,
  equipMaterialToUnit,
  deployFromBench,
} from '../src/engine/index.js';
import { RECOMMENDED_COMPS, getRecommendedCompById } from '../src/data/comps.js';

test('Sprint 2: equipMaterialToUnit attaches raw material and auto-merges 2nd material into forged relic', () => {
  const state = createInitialGameState();
  state.bench[0] = { instanceId: 'u_test_1', heroId: 'sun_wukong', star: 1, items: [] };
  deployFromBench(state, 0, 4, 2);
  state.materials = ['thunder_crystal', 'divine_iron'];

  const r1 = equipMaterialToUnit(state, 0, 'u_test_1');
  assert.equal(r1.ok, true);
  assert.equal(r1.forged, false);
  assert.equal(r1.unit.items.length, 1);
  assert.equal(r1.unit.items[0], 'thunder_crystal');
  assert.equal(state.materials.length, 1);

  const r2 = equipMaterialToUnit(state, 0, 'u_test_1');
  assert.equal(r2.ok, true);
  assert.equal(r2.forged, true);
  assert.ok(r2.relic?.id);
  assert.equal(r2.unit.items.length, 1);
  assert.equal(r2.unit.items[0], r2.relic.id);
  assert.equal(state.materials.length, 0);
});

test('Sprint 2: Comp Advisor has 4 original recommended comps with valid hero IDs', () => {
  assert.equal(RECOMMENDED_COMPS.length, 4);
  for (const c of RECOMMENDED_COMPS) {
    assert.ok(c.heroIds.length >= 4);
    assert.equal(getRecommendedCompById(c.id)?.name, c.name);
  }
});
