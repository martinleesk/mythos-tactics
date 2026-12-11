import test from 'node:test';
import assert from 'node:assert/strict';
import { generateSymmetricAltars } from '../src/data/altars.js';
import { findNextStep, hexDistance, hexKey } from '../src/engine/hex.js';
import { simulateCombat } from '../src/engine/combat.js';

function makeSeededRng(seed = 12345) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test('hexDistance and BFS findNextStep navigate around blocked hexes', () => {
  assert.equal(hexDistance({ row: 3, col: 2 }, { row: 3, col: 3 }), 1);
  assert.equal(hexDistance({ row: 5, col: 0 }, { row: 0, col: 0 }), 5);

  const occupied = new Set([hexKey(2, 2), hexKey(2, 3)]);
  const step = findNextStep({ row: 3, col: 2 }, { row: 1, col: 2 }, occupied, 1);
  assert.ok(step, 'Should find a detour step around blocked hexes');
  assert.equal(occupied.has(hexKey(step.row, step.col)), false);
});

test('generateSymmetricAltars produces mirrored player/enemy altar pairs', () => {
  const altars = generateSymmetricAltars({ count: 3, rng: makeSeededRng(88) });
  assert.equal(altars.length, 6);

  const playerAltars = altars.filter((a) => a.side === 'player');
  const enemyAltars = altars.filter((a) => a.side === 'enemy');
  assert.equal(playerAltars.length, 3);
  assert.equal(enemyAltars.length, 3);

  for (let i = 0; i < 3; i += 1) {
    assert.equal(playerAltars[i].row + enemyAltars[i].row, 5);
    assert.equal(playerAltars[i].col + enemyAltars[i].col, 5);
    assert.equal(playerAltars[i].typeId, enemyAltars[i].typeId);
  }
});

test('simulateCombat applies Altar Hex bonuses and resolves deterministically', () => {
  const altars = [
    { row: 4, col: 2, side: 'player', typeId: 'anvil_of_thunder', startManaBonus: 40 },
    { row: 4, col: 3, side: 'player', typeId: 'solar_altar', atkBonusPct: 0.25 },
  ];

  const config = {
    playerUnits: [
      { heroId: 'zeus', star: 2, row: 4, col: 2 },
      { heroId: 'athena', star: 2, row: 4, col: 3 },
      { heroId: 'sun_wukong', star: 2, row: 3, col: 2 },
    ],
    enemyUnits: [
      { heroId: 'anubis', star: 1, row: 2, col: 2 },
      { heroId: 'valkyrie', star: 1, row: 2, col: 3 },
    ],
    altars,
  };

  const run1 = simulateCombat({ ...config, rng: makeSeededRng(2026) });
  const run2 = simulateCombat({ ...config, rng: makeSeededRng(2026) });

  // 確定性重現
  assert.equal(run1.winner, 'player');
  assert.equal(run1.winner, run2.winner);
  assert.equal(run1.durationSec, run2.durationSec);

  // 驗證神壇靈格加成（宙斯原初始魔力 30 + 雷神之砧 40 = 70；奧林匹斯 2 神裔共鳴開戰神盾 > 0）
  const zeusSnap = run1.initialSnapshots.find((s) => s.heroId === 'zeus');
  assert.equal(zeusSnap.startMana, 70);
  assert.equal(zeusSnap.startShield > 0, true);

  // 驗證所有戰鬥統計數值有效（無 NaN）
  for (const row of run1.summary) {
    assert.equal(Number.isNaN(row.damageDealt), false);
    assert.equal(Number.isNaN(row.damageTaken), false);
    assert.equal(Number.isNaN(row.healingDone), false);
  }
  assert.equal(run1.events.some((e) => e.type === 'cast'), true);
});
