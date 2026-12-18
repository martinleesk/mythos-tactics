import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OVERTIME_START_SEC,
  createCombatSession,
  stepCombatTick,
} from '../src/engine/combat.js';
import { rollBlessingChoices, rerollSingleBlessing } from '../src/engine/blessings.js';
import { createInitialGameState } from '../src/engine/economy.js';
import { unequipAllItemsFromUnit } from '../src/engine/relics.js';

test('P1: 30s Overtime triggers overtime event and doubles surviving unit attack speed', () => {
  // Two super-tanky bosses so combat lasts past 30s
  const session = createCombatSession({
    playerUnits: [{ instanceId: 1, heroId: 'athena', star: 3, row: 5, col: 0, bossHpMult: 20 }],
    enemyUnits: [{ heroId: 'orochi', star: 3, row: 0, col: 5, bossHpMult: 20 }],
    altars: [],
    rng: () => 0.5,
  });

  const baseAs = session.pUnits[0].attackSpeed;
  let sawOvertime = false;
  for (let i = 0; i < 320 && !session.finished; i += 1) {
    const evs = stepCombatTick(session);
    if (evs.some((e) => e.type === 'overtime')) {
      sawOvertime = true;
      assert.ok(session.elapsed >= OVERTIME_START_SEC);
      break;
    }
  }
  assert.equal(sawOvertime, true);
  assert.ok(session.pUnits[0].attackSpeed >= baseAs * 1.99);
});

test('P1: rerollSingleBlessing swaps only the target slot with a unique unowned blessing', () => {
  const initial = rollBlessingChoices([], { count: 3, rng: () => 0.1 });
  const res = rerollSingleBlessing(initial, 1, [], { rng: () => 0.5 });
  assert.equal(res.ok, true);
  assert.equal(res.choices[0].id, initial[0].id);
  assert.equal(res.choices[2].id, initial[2].id);
  assert.notEqual(res.choices[1].id, initial[1].id);
  assert.equal(new Set(res.choices.map((c) => c.id)).size, 3);
});

test('P1: Magnetic Remover (unequipAllItemsFromUnit) returns materials & relics and consumes 1 remover', () => {
  const state = createInitialGameState();
  assert.equal(state.removers, 1);
  state.board.push({
    instanceId: 99,
    heroId: 'sun_wukong',
    star: 2,
    row: 4,
    col: 2,
    items: ['golden_cudgel', 'divine_iron'],
  });

  const res = unequipAllItemsFromUnit(state, 99);
  assert.equal(res.ok, true);
  assert.equal(res.removedCount, 2);
  assert.equal(state.removers, 0);
  assert.equal(state.board[0].items.length, 0);
  assert.ok(state.relics.includes('golden_cudgel'));
  assert.ok(state.materials.includes('divine_iron'));

  // Second call fails with NO_REMOVER
  state.board[0].items.push('golden_cudgel');
  const res2 = unequipAllItemsFromUnit(state, 99);
  assert.equal(res2.ok, false);
  assert.equal(res2.reason, 'NO_REMOVER');
});
