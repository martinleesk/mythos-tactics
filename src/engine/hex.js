/**
 * 8×7 標準六角格（odd-r offset，對標金鏟鏟／TFT 尺寸：雙方各 4 排 × 7 列 = 28 格）座標運算與 BFS 避障尋路
 * 純邏輯模組：不依賴 DOM 或 Three.js
 */

export const BOARD_ROWS = 8;
export const BOARD_COLS = 7;

export function hexKey(row, col) {
  return `${row},${col}`;
}

export function isInsideBoard(row, col, rows = BOARD_ROWS, cols = BOARD_COLS) {
  return row >= 0 && row < rows && col >= 0 && col < cols;
}

export function offsetToCube(row, col) {
  const x = col - ((row - (row & 1)) >> 1);
  const z = row;
  const y = -x - z;
  return { x, y, z };
}

export function hexDistance(a, b) {
  const ca = offsetToCube(a.row, a.col);
  const cb = offsetToCube(b.row, b.col);
  return Math.max(
    Math.abs(ca.x - cb.x),
    Math.abs(ca.y - cb.y),
    Math.abs(ca.z - cb.z)
  );
}

const EVEN_ROW_DIRS = [
  [-1, -1], [-1, 0],
  [0, -1],  [0, 1],
  [1, -1],  [1, 0],
];

const ODD_ROW_DIRS = [
  [-1, 0], [-1, 1],
  [0, -1], [0, 1],
  [1, 0],  [1, 1],
];

export function getHexNeighbors(row, col, rows = BOARD_ROWS, cols = BOARD_COLS) {
  const dirs = (row & 1) === 0 ? EVEN_ROW_DIRS : ODD_ROW_DIRS;
  const neighbors = [];
  for (const [dr, dc] of dirs) {
    const nr = row + dr;
    const nc = col + dc;
    if (isInsideBoard(nr, nc, rows, cols)) {
      neighbors.push({ row: nr, col: nc });
    }
  }
  return neighbors;
}

/**
 * 使用 BFS 尋找從 start 走向 goal（進入目標相鄰格或距離 <= range）的下一步合法空格
 */
export function findNextStep(start, goal, occupiedSet, range = 1, rows = BOARD_ROWS, cols = BOARD_COLS) {
  if (hexDistance(start, goal) <= range) {
    return null;
  }

  const startKey = hexKey(start.row, start.col);
  const queue = [{ row: start.row, col: start.col, firstStep: null }];
  const visited = new Set([startKey]);

  let bestFallback = null;
  let bestFallbackDist = hexDistance(start, goal);

  while (queue.length > 0) {
    const current = queue.shift();

    for (const next of getHexNeighbors(current.row, current.col, rows, cols)) {
      const key = hexKey(next.row, next.col);
      if (visited.has(key)) continue;
      if (occupiedSet.has(key)) continue;

      visited.add(key);
      const firstStep = current.firstStep ?? next;
      const distToGoal = hexDistance(next, goal);

      if (distToGoal <= range) {
        return firstStep;
      }

      if (distToGoal < bestFallbackDist) {
        bestFallbackDist = distToGoal;
        bestFallback = firstStep;
      }

      queue.push({ row: next.row, col: next.col, firstStep });
    }
  }

  return bestFallback;
}
