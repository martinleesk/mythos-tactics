import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BENCH_CAPACITY,
  buyFromShop,
  buyXp,
  calculateInterest,
  calculateStreakBonus,
  createInitialGameState,
  deployFromBench,
  moveBoardUnit,
  recallToBench,
  rerollShop,
  sellUnit,
  settleRoundEconomy,
} from '../src/engine/economy.js';

function makeSeededRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test('interest caps at +5 and streak bonuses scale cleanly', () => {
  assert.equal(calculateInterest(0), 0);
  assert.equal(calculateInterest(9), 0);
  assert.equal(calculateInterest(10), 1);
  assert.equal(calculateInterest(37), 3);
  assert.equal(calculateInterest(50), 5);
  assert.equal(calculateInterest(120), 5);

  assert.equal(calculateStreakBonus(1), 0);
  assert.equal(calculateStreakBonus(2), 1);
  assert.equal(calculateStreakBonus(4), 2);
  assert.equal(calculateStreakBonus(6), 3);
});

test('shop odds respect level 1 (1-cost only) and reroll deducts 2 gold', () => {
  const rng = makeSeededRng(101);
  const state = createInitialGameState({ rng });

  assert.equal(state.shop.length, 5);
  for (const offer of state.shop) {
    assert.equal(offer.cost, 1);
  }

  const beforeGold = state.gold;
  const res = rerollShop(state, { rng });
  assert.equal(res.ok, true);
  assert.equal(state.gold, beforeGold - 2);
});

test('3-of-a-kind auto star-up merges Ⅰ★ -> Ⅱ★★ -> Ⅲ★★★ recursively', () => {
  const state = createInitialGameState({ rng: makeSeededRng(7) });
  state.gold = 50;

  // 模擬連續買入 9 隻 1 費「哪吒」：應觸發 3 次升 2★ + 1 次連鎖升 3★
  let totalUpgrades = [];
  for (let i = 0; i < 9; i += 1) {
    state.shop[0] = { slot: 0, heroId: 'nezha', cost: 1, purchased: false };
    const buyRes = buyFromShop(state, 0);
    assert.equal(buyRes.ok, true);
    totalUpgrades = totalUpgrades.concat(buyRes.upgrades);
  }

  const remaining = state.bench.filter(Boolean);
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].heroId, 'nezha');
  assert.equal(remaining[0].star, 3);
  assert.equal(totalUpgrades.some((u) => u.newStar === 2), true);
  assert.equal(totalUpgrades.some((u) => u.newStar === 3), true);
});

test('bench capacity blocks non-merging purchase but allows direct 3-of-a-kind merge', () => {
  const state = createInitialGameState({ rng: makeSeededRng(9) });
  state.gold = 50;

  // 填滿 8 格備戰席（其中含 2 隻哪吒）
  for (let i = 0; i < BENCH_CAPACITY; i += 1) {
    state.bench[i] = {
      instanceId: 100 + i,
      heroId: i < 2 ? 'nezha' : 'anubis',
      star: 1,
    };
  }

  // 買第 3 隻不同英雄（valkyrie）應因備戰席滿而被拒
  state.shop[0] = { slot: 0, heroId: 'valkyrie', cost: 1, purchased: false };
  const blocked = buyFromShop(state, 0);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'BENCH_FULL');

  // 買第 3 隻哪吒應允許直接融合升 2★
  state.shop[1] = { slot: 1, heroId: 'nezha', cost: 1, purchased: false };
  const merged = buyFromShop(state, 1);
  assert.equal(merged.ok, true);
  assert.equal(merged.upgrades.length, 1);
  assert.equal(merged.upgrades[0].newStar, 2);
});

test('deploy, sell, buyXp, and round settlement update state accurately', () => {
  const rng = makeSeededRng(33);
  const state = createInitialGameState({ rng });
  state.gold = 25;

  const xpRes = buyXp(state);
  assert.equal(xpRes.ok, true);
  assert.equal(state.level, 3); // Lv1(2xp) -> Lv2(2xp) -> Lv3

  state.bench[0] = { instanceId: 901, heroId: 'zeus', star: 1 };
  const badHex = deployFromBench(state, 0, 1, 2); // 敵方半場
  assert.equal(badHex.ok, false);
  assert.equal(badHex.reason, 'INVALID_PLAYER_HEX');

  const okDeploy = deployFromBench(state, 0, 4, 2);
  assert.equal(okDeploy.ok, true);
  assert.equal(state.board.length, 1);

  const sellRes = sellUnit(state, 901);
  assert.equal(sellRes.ok, true);
  assert.equal(sellRes.refund, 4);

  const settle = settleRoundEconomy(state, { won: true, rng });
  assert.equal(settle.baseIncome, 5);
  assert.equal(settle.victoryBonus, 1);
  assert.equal(settle.interest, 2); // 25 gold -> +2 interest
  assert.equal(state.round, 2);
});

test('moveBoardUnit swaps positions and recallToBench returns unit cleanly', () => {
  const state = createInitialGameState({ rng: makeSeededRng(55) });
  state.level = 3;
  state.board = [
    { instanceId: 1, heroId: 'nezha', star: 1, row: 4, col: 1 },
    { instanceId: 2, heroId: 'athena', star: 1, row: 4, col: 2 },
  ];

  const swapRes = moveBoardUnit(state, 4, 1, 4, 2);
  assert.equal(swapRes.ok, true);
  assert.equal(swapRes.swapped, true);
  assert.equal(state.board[0].col, 2);
  assert.equal(state.board[1].col, 1);

  const recallRes = recallToBench(state, 4, 2);
  assert.equal(recallRes.ok, true);
  assert.equal(state.board.length, 1);
  assert.equal(state.bench[recallRes.benchIndex].heroId, 'nezha');
});
