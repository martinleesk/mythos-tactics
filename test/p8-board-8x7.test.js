import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_COLS, BOARD_ROWS, isInsideBoard } from '../src/engine/hex.js';
import { createInitialGameState, deployFromBench, simulateCombat } from '../src/engine/index.js';
import { mirrorBoardForPvP } from '../src/engine/roomProtocol.js';
import { generateSymmetricAltars } from '../src/data/altars.js';
import { WAVES } from '../src/data/waves.js';

test('Phase2-4: Board upgraded to standard 8×7 (28 player hexes + 28 enemy hexes)', () => {
  assert.equal(BOARD_ROWS, 8);
  assert.equal(BOARD_COLS, 7);
  assert.equal(isInsideBoard(7, 6), true);
  assert.equal(isInsideBoard(8, 6), false);
  assert.equal(isInsideBoard(7, 7), false);

  const state = createInitialGameState();
  state.level = 9;
  state.bonusBoardCap = 1; // 10-unit late-game cap
  state.bench[0] = { instanceId: 'u_edge', heroId: 'pangu', star: 1, items: [] };

  // Row 3 is now Enemy frontline — player deploy must be rejected
  assert.equal(deployFromBench(state, 0, 3, 3).ok, false);
  // Row 7, Col 6 is bottom-right Player backline — must succeed
  assert.equal(deployFromBench(state, 0, 7, 6).ok, true);
});

test('Phase2-4: 8×7 waves, symmetric altars, and legacy-safe PvP mirroring all stay strictly in bounds', () => {
  for (const wave of WAVES) {
    for (const u of wave.units) {
      assert.ok(u.row >= 0 && u.row <= 3, `Wave ${wave.stage} ${u.heroId} row ${u.row} must be in enemy half 0..3`);
      assert.ok(u.col >= 0 && u.col <= 6, `Wave ${wave.stage} ${u.heroId} col ${u.col} must be in 0..6`);
    }
  }

  const altars = generateSymmetricAltars({ count: 3 });
  for (const a of altars) {
    assert.equal(isInsideBoard(a.row, a.col), true);
    if (a.side === 'player') assert.ok(a.row >= 4 && a.row <= 7);
    else assert.ok(a.row >= 0 && a.row <= 3);
  }

  // Legacy 6×6 ghost snapshot with row: 3 must clamp into enemy half (row <= 3)
  const legacyMirrored = mirrorBoardForPvP([{ heroId: 'zeus', star: 2, row: 3, col: 5 }]);
  assert.ok(legacyMirrored[0].row >= 0 && legacyMirrored[0].row <= 3);
  assert.ok(legacyMirrored[0].col >= 0 && legacyMirrored[0].col <= 6);

  // Full 10-unit Lv9+Crown board combat resolves cleanly on 8×7
  const playerUnits = [
    { heroId: 'pangu', star: 2, row: 4, col: 1 },
    { heroId: 'athena', star: 2, row: 4, col: 2 },
    { heroId: 'sun_wukong', star: 2, row: 4, col: 3 },
    { heroId: 'thor', star: 2, row: 4, col: 4 },
    { heroId: 'poseidon', star: 2, row: 4, col: 5 },
    { heroId: 'nezha', star: 2, row: 5, col: 2 },
    { heroId: 'valkyrie', star: 2, row: 5, col: 4 },
    { heroId: 'apollo', star: 2, row: 7, col: 0 },
    { heroId: 'odin', star: 2, row: 7, col: 3 },
    { heroId: 'osiris', star: 2, row: 7, col: 6 },
  ];
  const sim = simulateCombat({ playerUnits, enemyUnits: WAVES[9].units, altars });
  assert.ok(sim.winner === 'player' || sim.winner === 'enemy');
});
