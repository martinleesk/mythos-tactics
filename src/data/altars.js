/**
 * 神壇靈格（Altar Hex）資料表與對稱生成規則
 */

import { BOARD_COLS, BOARD_ROWS } from '../engine/hex.js';

export const ALTAR_TYPES = Object.freeze({
  anvil_of_thunder: {
    id: 'anvil_of_thunder',
    name: '雷神之砧',
    pantheon: 'norse',
    startManaBonus: 40,
  },
  mystic_mist: {
    id: 'mystic_mist',
    name: '靈山仙霧',
    pantheon: 'eastern',
    dodgeBonus: 0.25,
  },
  solar_altar: {
    id: 'solar_altar',
    name: '日輪祭壇',
    pantheon: 'egyptian',
    atkBonusPct: 0.25,
  },
  olympus_flame: {
    id: 'olympus_flame',
    name: '奧林匹斯聖火',
    pantheon: 'greek',
    regenMaxHpPctPerSec: 0.05,
  },
});

export const ALTAR_TYPE_IDS = Object.freeze(Object.keys(ALTAR_TYPES));

/**
 * 在 8×7 標準棋盤上於雙方半場對稱生成 2–3 個神壇靈格
 * 玩家半場：row 4..7；敵方半場：row 0..3（對稱點 (rows - 1 - row, cols - 1 - col)）
 */
export function generateSymmetricAltars({ count = 2, rng = Math.random, rows = BOARD_ROWS, cols = BOARD_COLS } = {}) {
  const clampedCount = Math.max(2, Math.min(3, count));
  const usedKeys = new Set();
  const altars = [];

  let guard = 0;
  while (altars.length < clampedCount * 2 && guard < 100) {
    guard += 1;
    const playerRow = Math.floor(rows / 2) + Math.floor(rng() * Math.floor(rows / 2));
    const playerCol = Math.floor(rng() * cols);
    const key = `${playerRow},${playerCol}`;
    if (usedKeys.has(key)) continue;

    usedKeys.add(key);
    const typeId = ALTAR_TYPE_IDS[Math.floor(rng() * ALTAR_TYPE_IDS.length)];
    const altarDef = ALTAR_TYPES[typeId];

    altars.push({
      row: playerRow,
      col: playerCol,
      side: 'player',
      typeId,
      ...altarDef,
    });
    altars.push({
      row: rows - 1 - playerRow,
      col: cols - 1 - playerCol,
      side: 'enemy',
      typeId,
      ...altarDef,
    });
  }

  return altars;
}
