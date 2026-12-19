/**
 * 經濟、商店機率、備戰席、布陣與三合一神格升階狀態機
 * 純邏輯模組：不依賴 DOM 或 Three.js
 */

import { HEROES, getHeroById } from '../data/heroes.js';
import { getItemById } from '../data/relics.js';
import { getCharmById, rollShopCharm } from '../data/charms.js';
import { BOARD_COLS, BOARD_ROWS, isInsideBoard } from './hex.js';

export const BENCH_CAPACITY = 8;
export const SHOP_SLOTS = 5;
export const ROLL_COST = 2;
export const BUY_XP_COST = 4;
export const BUY_XP_AMOUNT = 4;
export const MAX_LEVEL = 9;

export const LEVEL_XP_REQUIREMENTS = Object.freeze({
  1: 2,
  2: 2,
  3: 6,
  4: 10,
  5: 20,
  6: 36,
  7: 56,
  8: 76,
  9: Infinity,
});

/**
 * 各等級對應 1–5 費英雄商店出現機率（含 7/8/9 級 5 費傳說主神機率）
 */
export const SHOP_ODDS_BY_LEVEL = Object.freeze({
  1: { 1: 1.0,  2: 0.0,  3: 0.0,  4: 0.0,  5: 0.0  },
  2: { 1: 0.75, 2: 0.25, 3: 0.0,  4: 0.0,  5: 0.0  },
  3: { 1: 0.55, 2: 0.35, 3: 0.10, 4: 0.0,  5: 0.0  },
  4: { 1: 0.40, 2: 0.35, 3: 0.20, 4: 0.05, 5: 0.0  },
  5: { 1: 0.30, 2: 0.35, 3: 0.25, 4: 0.10, 5: 0.0  },
  6: { 1: 0.20, 2: 0.32, 3: 0.33, 4: 0.15, 5: 0.0  },
  7: { 1: 0.14, 2: 0.24, 3: 0.34, 4: 0.25, 5: 0.03 },
  8: { 1: 0.10, 2: 0.18, 3: 0.32, 4: 0.32, 5: 0.08 },
  9: { 1: 0.06, 2: 0.14, 3: 0.28, 4: 0.34, 5: 0.18 },
});

const HEROES_BY_COST = Object.freeze(
  [1, 2, 3, 4, 5].reduce((acc, cost) => {
    acc[cost] = HEROES.filter((h) => h.cost === cost);
    return acc;
  }, {})
);

export const POOL_COUNTS_BY_COST = Object.freeze({
  1: 22,
  2: 20,
  3: 17,
  4: 10,
  5: 9,
});

export const ALL_PANTHEON_IDS = Object.freeze([
  'eastern', 'greek', 'norse', 'egyptian', 'japanese',
  'babylon', 'celtic', 'maya', 'avalon', 'slavic',
]);

export function pickActivePantheons({ poolMode = 'all', count = 6, rng = Math.random } = {}) {
  if (poolMode !== 'rotation') return [...ALL_PANTHEON_IDS];
  const copy = [...ALL_PANTHEON_IDS];
  const picks = [];
  const target = Math.max(2, Math.min(copy.length, count));
  while (picks.length < target && copy.length > 0) {
    const idx = Math.floor(rng() * copy.length);
    picks.push(copy.splice(idx, 1)[0]);
  }
  return picks;
}

export function createChampionPool(activePantheons = null) {
  const allowed = Array.isArray(activePantheons) && activePantheons.length > 0
    ? new Set(activePantheons)
    : null;
  const pool = {};
  for (const h of HEROES) {
    pool[h.id] = !allowed || allowed.has(h.pantheon) ? (POOL_COUNTS_BY_COST[h.cost] ?? 10) : 0;
  }
  return pool;
}

export function getRemainingPoolCount(pool, heroId) {
  if (!pool) return 0;
  return Math.max(0, pool[heroId] ?? 0);
}

export function takeFromPool(pool, heroId, count = 1) {
  if (!pool || !heroId || count <= 0) return 0;
  const cur = pool[heroId] ?? 0;
  const taken = Math.min(cur, count);
  pool[heroId] = cur - taken;
  return taken;
}

export function returnToPool(pool, heroId, count = 1) {
  if (!pool || !heroId || count <= 0) return 0;
  const hero = getHeroById(heroId);
  const cap = hero ? (POOL_COUNTS_BY_COST[hero.cost] ?? 22) : 22;
  const cur = pool[heroId] ?? 0;
  const next = Math.min(cap, cur + count);
  pool[heroId] = next;
  return next - cur;
}

export function createInitialGameState({ rng = Math.random, poolMode = 'all', activePantheons = null } = {}) {
  const resolvedPantheons = Array.isArray(activePantheons) && activePantheons.length > 0
    ? [...activePantheons]
    : pickActivePantheons({ poolMode, rng });
  const pool = createChampionPool(resolvedPantheons);
  const state = {
    gold: 10,
    level: 1,
    xp: 0,
    round: 1,
    playerHp: 100,
    winStreak: 0,
    lossStreak: 0,
    shopLocked: false,
    nextInstanceId: 1,
    bonusBoardCap: 0,
    interestCap: 5,
    freeRerolls: 0,
    blessings: [],
    triggeredBlessingStages: [],
    materials: [],
    relics: [],
    removers: 1,
    ascensionAvailable: true,
    ascendedInstanceId: null,
    shopCharm: rollShopCharm(rng),
    activeCharmId: null,
    poolMode,
    activePantheons: resolvedPantheons,
    pool,
    board: [],
    bench: Array(BENCH_CAPACITY).fill(null),
    shop: [],
  };

  state.shop = generateShopOffers(state.level, rng, state.pool);
  return state;
}

export function calculateInterest(gold, maxInterest = 5) {
  return Math.min(maxInterest, Math.floor(Math.max(0, gold) / 10));
}

export function calculateStreakBonus(streak) {
  if (streak >= 5) return 3;
  if (streak >= 4) return 2;
  if (streak >= 2) return 1;
  return 0;
}

/**
 * 計算有效上場人口上限（等級 + 賜福加成 + 諸神王冠裝備／倉庫加成）
 */
export function getEffectiveBoardCap(state) {
  let crownBonus = 0;
  for (const unit of state.board ?? []) {
    for (const itemId of unit.items ?? []) {
      const item = getItemById(itemId);
      if (item?.teamSizeBonus) crownBonus += item.teamSizeBonus;
    }
  }
  for (const relicId of state.relics ?? []) {
    const item = getItemById(relicId);
    if (item?.teamSizeBonus) crownBonus += item.teamSizeBonus;
  }
  return state.level + (state.bonusBoardCap ?? 0) + crownBonus;
}

export function pickCostForLevel(level, rng = Math.random) {
  const clamped = Math.max(1, Math.min(MAX_LEVEL, level));
  const odds = SHOP_ODDS_BY_LEVEL[clamped];
  const roll = rng();
  let cumulative = 0;

  for (const cost of [1, 2, 3, 4, 5]) {
    cumulative += odds[cost] ?? 0;
    if (roll < cumulative) return cost;
  }
  return 1;
}

export function generateShopOffers(level, rng = Math.random, pool = null) {
  const offers = [];
  for (let i = 0; i < SHOP_SLOTS; i += 1) {
    const cost = pickCostForLevel(level, rng);
    const tierHeroes = HEROES_BY_COST[cost] ?? HEROES_BY_COST[1];
    let picked = null;

    if (pool) {
      const avail = tierHeroes.filter((h) => (pool[h.id] ?? 0) > 0);
      const candidates = avail.length > 0 ? avail : HEROES.filter((h) => (pool[h.id] ?? 0) > 0);
      if (candidates.length > 0) {
        const totalCopies = candidates.reduce((sum, h) => sum + (pool[h.id] ?? 0), 0);
        let r = rng() * totalCopies;
        for (const h of candidates) {
          r -= pool[h.id] ?? 0;
          if (r <= 0) {
            picked = h;
            break;
          }
        }
        if (!picked) picked = candidates[candidates.length - 1];
      }
    }

    if (!picked) {
      picked = tierHeroes[Math.floor(rng() * tierHeroes.length)];
    }

    offers.push({
      slot: i,
      heroId: picked.id,
      cost: picked.cost,
      purchased: false,
    });
  }
  return offers;
}

export function addXp(state, amount) {
  if (state.level >= MAX_LEVEL || amount <= 0) return state;
  state.xp += amount;

  while (state.level < MAX_LEVEL) {
    const needed = LEVEL_XP_REQUIREMENTS[state.level];
    if (state.xp < needed) break;
    state.xp -= needed;
    state.level += 1;
  }

  if (state.level >= MAX_LEVEL) {
    state.xp = 0;
  }
  return state;
}

export function buyXp(state) {
  if (state.level >= MAX_LEVEL) {
    return { ok: false, reason: 'MAX_LEVEL' };
  }
  if (state.gold < BUY_XP_COST) {
    return { ok: false, reason: 'INSUFFICIENT_GOLD' };
  }
  state.gold -= BUY_XP_COST;
  addXp(state, BUY_XP_AMOUNT);
  return { ok: true, level: state.level, xp: state.xp, gold: state.gold };
}

export function rerollShop(state, { rng = Math.random, free = false } = {}) {
  const useFreeToken = !free && (state.freeRerolls ?? 0) > 0;
  const cost = free || useFreeToken ? 0 : ROLL_COST;
  if (state.gold < cost) {
    return { ok: false, reason: 'INSUFFICIENT_GOLD' };
  }
  if (useFreeToken) {
    state.freeRerolls -= 1;
  } else {
    state.gold -= cost;
  }
  state.shop = generateShopOffers(state.level, rng, state.pool ?? null);
  return { ok: true, shop: state.shop, gold: state.gold, usedFreeReroll: useFreeToken };
}

function getAllOwnedCopies(state, heroId, star) {
  const copies = [];
  for (let i = 0; i < state.board.length; i += 1) {
    const u = state.board[i];
    if (u.heroId === heroId && u.star === star) {
      copies.push({ location: 'board', index: i, unit: u });
    }
  }
  for (let i = 0; i < state.bench.length; i += 1) {
    const u = state.bench[i];
    if (u && u.heroId === heroId && u.star === star) {
      copies.push({ location: 'bench', index: i, unit: u });
    }
  }
  return copies;
}

/**
 * 檢查並執行三合一神格升階（Ⅰ★ → Ⅱ★★ → Ⅲ★★★），支援連鎖融合
 * 優先保留場上棋子的站位
 */
export function tryAutoStarUp(state, heroId) {
  const upgrades = [];

  for (let star = 1; star <= 2; star += 1) {
    while (true) {
      const copies = getAllOwnedCopies(state, heroId, star);
      if (copies.length < 3) break;

      const [anchor, second, third] = copies;
      anchor.unit.star = star + 1;

      // 合併裝備（最多保留 3 件，溢出返還神器背包）
      const combinedItems = [
        ...(anchor.unit.items ?? []),
        ...(second.unit.items ?? []),
        ...(third.unit.items ?? []),
      ];
      anchor.unit.items = combinedItems.slice(0, 3);
      if (combinedItems.length > 3) {
        if (!Array.isArray(state.relics)) state.relics = [];
        state.relics.push(...combinedItems.slice(3));
      }

      // 移除另外兩隻（若在 board，需從後往前刪避免索引偏移）
      const toRemove = [second, third];
      const boardIndices = toRemove
        .filter((c) => c.location === 'board')
        .map((c) => c.index)
        .sort((a, b) => b - a);

      for (const idx of boardIndices) {
        state.board.splice(idx, 1);
      }
      for (const c of toRemove) {
        if (c.location === 'bench') {
          state.bench[c.index] = null;
        }
      }

      upgrades.push({
        heroId,
        newStar: star + 1,
        instanceId: anchor.unit.instanceId,
        location: anchor.location,
      });
    }
  }

  return upgrades;
}

export function buyFromShop(state, slotIndex) {
  const offer = state.shop[slotIndex];
  if (!offer || offer.purchased) {
    return { ok: false, reason: 'INVALID_SLOT' };
  }
  if (state.gold < offer.cost) {
    return { ok: false, reason: 'INSUFFICIENT_GOLD' };
  }

  const emptyBenchIndex = state.bench.findIndex((slot) => slot === null);
  const existingOneStarCopies = getAllOwnedCopies(state, offer.heroId, 1);
  const canDirectMerge = existingOneStarCopies.length >= 2;

  if (emptyBenchIndex === -1 && !canDirectMerge) {
    return { ok: false, reason: 'BENCH_FULL' };
  }

  state.gold -= offer.cost;
  offer.purchased = true;
  if (state.pool) takeFromPool(state.pool, offer.heroId, 1);

  const newUnit = {
    instanceId: state.nextInstanceId,
    heroId: offer.heroId,
    star: 1,
  };
  state.nextInstanceId += 1;

  if (emptyBenchIndex !== -1) {
    state.bench[emptyBenchIndex] = newUnit;
  } else {
    // 備戰席已滿但湊齊 3 隻直接融合
    state.bench.push(newUnit);
  }

  const upgrades = tryAutoStarUp(state, offer.heroId);
  if (state.bench.length > BENCH_CAPACITY) {
    state.bench.length = BENCH_CAPACITY;
  }

  return {
    ok: true,
    gold: state.gold,
    upgrades,
  };
}

export function calculateSellValue(heroId, star) {
  const hero = getHeroById(heroId);
  if (!hero) return 0;
  if (star === 1) return hero.cost;
  if (star === 2) return hero.cost === 1 ? 3 : hero.cost * 3 - 1;
  return hero.cost === 1 ? 9 : hero.cost * 9 - 2;
}

export function sellUnit(state, instanceId) {
  const boardIdx = state.board.findIndex((u) => u.instanceId === instanceId);
  if (boardIdx !== -1) {
    const [removed] = state.board.splice(boardIdx, 1);
    const refund = calculateSellValue(removed.heroId, removed.star);
    state.gold += refund;
    if (state.pool) returnToPool(state.pool, removed.heroId, removed.star === 1 ? 1 : removed.star === 2 ? 3 : 9);
    return { ok: true, refund, gold: state.gold };
  }

  const benchIdx = state.bench.findIndex((u) => u && u.instanceId === instanceId);
  if (benchIdx !== -1) {
    const removed = state.bench[benchIdx];
    state.bench[benchIdx] = null;
    const refund = calculateSellValue(removed.heroId, removed.star);
    state.gold += refund;
    if (state.pool) returnToPool(state.pool, removed.heroId, removed.star === 1 ? 1 : removed.star === 2 ? 3 : 9);
    return { ok: true, refund, gold: state.gold };
  }

  return { ok: false, reason: 'UNIT_NOT_FOUND' };
}

/**
 * 將備戰席英雄部署至玩家半場（row 3..5），或與目標格英雄互換
 */
export function deployFromBench(state, benchIndex, row, col) {
  const unit = state.bench[benchIndex];
  if (!unit) return { ok: false, reason: 'EMPTY_BENCH_SLOT' };
  if (!isInsideBoard(row, col, BOARD_ROWS, BOARD_COLS) || row < BOARD_ROWS / 2) {
    return { ok: false, reason: 'INVALID_PLAYER_HEX' };
  }

  const existingIdx = state.board.findIndex((u) => u.row === row && u.col === col);
  if (existingIdx !== -1) {
    const swapped = state.board[existingIdx];
    state.board[existingIdx] = { ...unit, row, col };
    state.bench[benchIndex] = {
      instanceId: swapped.instanceId,
      heroId: swapped.heroId,
      star: swapped.star,
    };
    return { ok: true, swapped: true };
  }

  if (state.board.length >= getEffectiveBoardCap(state)) {
    return { ok: false, reason: 'BOARD_CAP_REACHED' };
  }

  state.bench[benchIndex] = null;
  state.board.push({ ...unit, row, col });
  return { ok: true, swapped: false };
}

/**
 * 在玩家半場（row 3..5）移動或互換兩名場上英雄
 */
export function moveBoardUnit(state, fromRow, fromCol, toRow, toCol) {
  if (!isInsideBoard(toRow, toCol, BOARD_ROWS, BOARD_COLS) || toRow < BOARD_ROWS / 2) {
    return { ok: false, reason: 'INVALID_PLAYER_HEX' };
  }
  const sourceIdx = state.board.findIndex((u) => u.row === fromRow && u.col === fromCol);
  if (sourceIdx === -1) {
    return { ok: false, reason: 'UNIT_NOT_FOUND' };
  }
  if (fromRow === toRow && fromCol === toCol) {
    return { ok: true, swapped: false };
  }

  const targetIdx = state.board.findIndex((u) => u.row === toRow && u.col === toCol);
  if (targetIdx !== -1) {
    state.board[targetIdx].row = fromRow;
    state.board[targetIdx].col = fromCol;
    state.board[sourceIdx].row = toRow;
    state.board[sourceIdx].col = toCol;
    return { ok: true, swapped: true };
  }

  state.board[sourceIdx].row = toRow;
  state.board[sourceIdx].col = toCol;
  return { ok: true, swapped: false };
}

/**
 * 將場上英雄撤回至備戰席空格
 */
export function recallToBench(state, row, col) {
  const boardIdx = state.board.findIndex((u) => u.row === row && u.col === col);
  if (boardIdx === -1) {
    return { ok: false, reason: 'UNIT_NOT_FOUND' };
  }
  const emptyBenchIdx = state.bench.findIndex((slot) => slot === null);
  if (emptyBenchIdx === -1) {
    return { ok: false, reason: 'BENCH_FULL' };
  }

  const [removed] = state.board.splice(boardIdx, 1);
  state.bench[emptyBenchIdx] = {
    instanceId: removed.instanceId,
    heroId: removed.heroId,
    star: removed.star,
  };
  return { ok: true, benchIndex: emptyBenchIdx };
}

/**
 * 回合結算經濟收入（基礎 5 幣 + 利息 + 連勝／連敗 + 勝場 +1 幣 + 自動 +2 經驗＋免費刷新商店）
 */
export function getShopOddsForLevel(level = 1) {
  const clamped = Math.max(1, Math.min(MAX_LEVEL, Number(level) || 1));
  return SHOP_ODDS_BY_LEVEL[clamped];
}

export function toggleShopLock(state) {
  state.shopLocked = !state.shopLocked;
  return state.shopLocked;
}

/**
 * 檢查購買多 1 隻 heroId 後可否觸發升星：
 * - 回傳 3：買入即升 3★！
 * - 回傳 2：買入即升 2★！
 * - 回傳 1：場上／備戰席已有 1 隻（對子提示）
 * - 回傳 0：尚未擁有
 */
export function getUpgradeHint(state, heroId) {
  const star1 = getAllOwnedCopies(state, heroId, 1).length;
  const star2 = getAllOwnedCopies(state, heroId, 2).length;
  if (star2 >= 2 && star1 >= 2) return 3;
  if (star1 >= 2) return 2;
  if (star1 >= 1 || star2 >= 1) return 1;
  return 0;
}

export function settleRoundEconomy(state, { won, rng = Math.random, freeRerollBonus = 0 } = {}) {
  const baseIncome = 5;
  const interest = calculateInterest(state.gold, state.interestCap ?? 5);

  if (won) {
    state.winStreak += 1;
    state.lossStreak = 0;
  } else {
    state.lossStreak += 1;
    state.winStreak = 0;
  }

  const streakBonus = calculateStreakBonus(won ? state.winStreak : state.lossStreak);
  const victoryBonus = won ? 1 : 0;
  const totalIncome = baseIncome + interest + streakBonus + victoryBonus;

  state.gold += totalIncome;
  state.round += 1;
  if (freeRerollBonus > 0) {
    state.freeRerolls = (state.freeRerolls ?? 0) + freeRerollBonus;
  }
  addXp(state, 2);
  if (state.shopLocked) {
    // 鎖定商店：本回合保留商店內容，過完一輪自動解鎖
    state.shopLocked = false;
  } else {
    state.shop = generateShopOffers(state.level, rng, state.pool ?? null);
  }
  state.activeCharmId = null;
  state.shopCharm = rollShopCharm(rng);

  return {
    baseIncome,
    interest,
    streakBonus,
    victoryBonus,
    totalIncome,
    gold: state.gold,
    level: state.level,
    round: state.round,
  };
}

/**
 * 購買本回合商店戰術神諭秘卷（每回合限購 1 次，支援即刻經濟／刷新／戰鬥強化）
 */
export function buyShopCharm(state, { rng = Math.random } = {}) {
  const charm = state.shopCharm;
  if (!charm || state.activeCharmId) {
    return { ok: false, reason: 'CHARM_UNAVAILABLE' };
  }
  if (state.gold < charm.cost) {
    return { ok: false, reason: 'INSUFFICIENT_GOLD' };
  }
  state.gold -= charm.cost;
  state.activeCharmId = charm.id;
  state.shopCharm = null;

  const eff = charm.effect ?? {};
  if (eff.instantFreeRerolls) {
    state.freeRerolls = (state.freeRerolls ?? 0) + eff.instantFreeRerolls;
  }
  if (eff.instantXp) {
    addXp(state, eff.instantXp);
  }
  return {
    ok: true,
    charm,
    grantMaterialCount: eff.instantMaterial ?? 0,
    gold: state.gold,
  };
}

/**
 * 神格飛升（Mythic Ascension）：每局 1 次免費將場上 1 名主力英雄進階為創世神形態
 * 永久獲得：最大生命 +35%、攻擊 +28%、護甲 +15、攻速 +15%、開戰護盾 +200、開戰魔力 +20
 */
export function ascendBoardUnit(state, instanceId) {
  if (!state.ascensionAvailable) {
    return { ok: false, reason: 'ASCENSION_USED' };
  }
  const unit = state.board.find((u) => u.instanceId === instanceId);
  if (!unit) {
    return { ok: false, reason: 'UNIT_NOT_FOUND' };
  }
  unit.ascended = true;
  state.ascensionAvailable = false;
  state.ascendedInstanceId = unit.instanceId;
  return { ok: true, unit };
}
