import test from 'node:test';
import assert from 'node:assert/strict';
import { BLESSINGS } from '../src/data/blessings.js';
import { findRelicByMaterials, RELICS } from '../src/data/relics.js';
import { WAVES } from '../src/data/waves.js';
import {
  applyBlessingToState,
  createInitialGameState,
  deployFromBench,
  equipRelicToUnit,
  forgeRelic,
  grantRandomMaterial,
  rerollShop,
  rollBlessingChoices,
  shouldTriggerBlessing,
  simulateCombat,
} from '../src/engine/index.js';

function makeSeededRng(seed = 2026) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test('Oracle Blessing has 15+ unique blessings and triggers on stages 2, 4, 7', () => {
  assert.equal(BLESSINGS.length >= 15, true);
  assert.equal(shouldTriggerBlessing(2, []), true);
  assert.equal(shouldTriggerBlessing(2, [2]), false);
  assert.equal(shouldTriggerBlessing(3, []), false);
  assert.equal(shouldTriggerBlessing(4, [2]), true);
  assert.equal(shouldTriggerBlessing(7, [2, 4]), true);

  const choices = rollBlessingChoices(['double_altar_power'], { rng: makeSeededRng(11) });
  assert.equal(choices.length, 3);
  assert.equal(new Set(choices.map((c) => c.id)).size, 3);
  assert.equal(choices.some((c) => c.id === 'double_altar_power'), false);
});

test('Oracle Blessing instant & economy effects apply cleanly', () => {
  const rng = makeSeededRng(21);
  const state = createInitialGameState({ rng });

  // 諸神同行：上場上限 +1
  const resCap = applyBlessingToState(state, 'celestial_expansion', { rng });
  assert.equal(resCap.ok, true);
  assert.equal(state.bonusBoardCap, 1);

  state.bench[0] = { instanceId: 1, heroId: 'nezha', star: 1 };
  state.bench[1] = { instanceId: 2, heroId: 'anubis', star: 1 };
  assert.equal(deployFromBench(state, 0, 4, 1).ok, true);
  assert.equal(deployFromBench(state, 1, 4, 2).ok, true);
  assert.equal(state.board.length, 2); // Lv.1 + bonusBoardCap 1 = 2

  // 命運重鑄：免費刷新不扣聖幣
  applyBlessingToState(state, 'free_oracle_reroll', { rng });
  const goldBefore = state.gold;
  const rerollRes = rerollShop(state, { rng });
  assert.equal(rerollRes.ok, true);
  assert.equal(rerollRes.usedFreeReroll, true);
  assert.equal(state.gold, goldBefore);
});

test('Relic Forge crafts mythological relics from 2 materials and equips onto heroes', () => {
  assert.equal(RELICS.length, 10);
  assert.equal(findRelicByMaterials('divine_iron', 'sacred_feather')?.id, 'golden_cudgel');
  assert.equal(findRelicByMaterials('sacred_feather', 'divine_iron')?.id, 'golden_cudgel');
  assert.equal(findRelicByMaterials('thunder_crystal', 'divine_iron')?.id, 'mjolnir_hammer');
  assert.equal(findRelicByMaterials('divine_iron', 'spirit_jade')?.id, 'aegis_shield');
  assert.equal(findRelicByMaterials('thunder_crystal', 'sacred_feather')?.id, 'eye_of_horus');

  const state = createInitialGameState({ rng: makeSeededRng(33) });
  state.materials = ['thunder_crystal', 'divine_iron'];
  const forged = forgeRelic(state, 0, 1);
  assert.equal(forged.ok, true);
  assert.equal(forged.relic.id, 'mjolnir_hammer');
  assert.equal(state.materials.length, 0);
  assert.equal(state.relics.length, 1);

  state.board = [{ instanceId: 50, heroId: 'thor', star: 1, row: 4, col: 2 }];
  const equipped = equipRelicToUnit(state, 0, 50);
  assert.equal(equipped.ok, true);
  assert.deepEqual(state.board[0].items, ['mjolnir_hammer']);
  assert.equal(state.relics.length, 0);

  const dropped = grantRandomMaterial(state, { rng: makeSeededRng(77) });
  assert.ok(dropped?.id);
  assert.equal(state.materials.length, 1);
});

test('combat applies double_altar_power blessing, equipped relics, and 10-stage giant bosses', () => {
  assert.equal(WAVES.length, 10);
  assert.equal(WAVES[4].isBoss, true);
  assert.equal(WAVES[9].isBoss, true);
  assert.equal(WAVES[4].units.some((u) => u.isBossUnit), true);
  assert.equal(WAVES[9].units.some((u) => u.isBossUnit), true);

  const altars = [
    { row: 4, col: 2, side: 'player', typeId: 'solar_altar', atkBonusPct: 0.25 },
  ];

  const baseRun = simulateCombat({
    playerUnits: [{ heroId: 'sun_wukong', star: 2, row: 4, col: 2 }],
    enemyUnits: WAVES[0].units,
    altars,
    rng: makeSeededRng(99),
  });

  const boostedRun = simulateCombat({
    playerUnits: [{ heroId: 'sun_wukong', star: 2, row: 4, col: 2, items: ['golden_cudgel'] }],
    enemyUnits: WAVES[0].units,
    altars,
    playerBlessings: ['double_altar_power', 'olympus_bastion'],
    rng: makeSeededRng(99),
  });

  const baseSnap = baseRun.initialSnapshots.find((s) => s.heroId === 'sun_wukong');
  const boostedSnap = boostedRun.initialSnapshots.find((s) => s.heroId === 'sun_wukong');

  assert.equal(boostedSnap.atk > baseSnap.atk, true);
  assert.equal(boostedSnap.startShield >= 220, true);
});
