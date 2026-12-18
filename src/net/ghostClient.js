/**
 * 全球非同步真人幽靈天梯用戶端（Async Ghost PvP Client）
 * - 連接已部署嘅 Cloudflare Workers + Durable Objects SQLite 後端
 * - 單人 0 秒配對全球真實玩家同關陣容快照，無網路或超時自動無縫降級回內建神話陣容
 */

import { mirrorBoardForPvP } from '../engine/roomProtocol.js';

export const GHOST_API_BASE = 'https://mythos-tactics-multiplayer.martinleesk.workers.dev';

export function serializeBoardForGhost(board = []) {
  return (Array.isArray(board) ? board : [])
    .filter((u) => u && u.heroId)
    .slice(0, 10)
    .map((u) => ({
      heroId: u.heroId,
      star: u.star ?? 1,
      row: u.row ?? 4,
      col: u.col ?? 2,
      items: Array.isArray(u.items) ? u.items.slice(0, 3) : [],
    }));
}

export async function submitGhostSnapshot(
  { stage, playerName, tacticianId, board },
  { fetchImpl = globalThis.fetch, baseUrl = GHOST_API_BASE, timeoutMs = 2200 } = {}
) {
  const cleanBoard = serializeBoardForGhost(board);
  if (!fetchImpl || cleanBoard.length === 0) return { ok: false, reason: 'SKIPPED' };

  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const res = await fetchImpl(`${baseUrl}/ghost/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stage,
        playerName: playerName || '無名弈師',
        tacticianId: tacticianId || 'flame_hero',
        board: cleanBoard,
      }),
      signal: ctrl?.signal,
    });
    if (!res.ok) return { ok: false, reason: `HTTP_${res.status}` };
    return await res.json();
  } catch (err) {
    return { ok: false, reason: err?.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_ERROR' };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function fetchGhostOpponent(
  { stage, excludePlayer = '' },
  { fetchImpl = globalThis.fetch, baseUrl = GHOST_API_BASE, timeoutMs = 2200 } = {}
) {
  if (!fetchImpl) return null;
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const q = new URLSearchParams({ stage: String(stage) });
    if (excludePlayer) q.set('exclude', excludePlayer);
    const res = await fetchImpl(`${baseUrl}/ghost/match?${q.toString()}`, {
      method: 'GET',
      signal: ctrl?.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.ok || !data.ghost || !Array.isArray(data.ghost.board) || data.ghost.board.length === 0) {
      return null;
    }
    return {
      ...data.ghost,
      mirroredUnits: mirrorBoardForPvP(data.ghost.board),
    };
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * 取得香港時區（UTC+8）今日日期字串 YYYY-MM-DD，供「每日神域挑戰」全球同種子使用
 */
export function getDailyChallengeKey(date = new Date()) {
  const hkMs = date.getTime() + 8 * 3600 * 1000;
  const d = new Date(hkMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * 確定性偽隨機數產生器（xmur3 + Mulberry32），確保全球玩家同日每日挑戰抽到完全相同奇觀、神壇與開局商店
 */
export function createSeededRng(seedStr) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i += 1) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = (Math.imul(h ^ (h >>> 16), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export async function submitLeaderboardRun(
  { boardKey = 'global', playerName, tacticianId, mode, stage, victory, hpLeft, board },
  { fetchImpl = globalThis.fetch, baseUrl = GHOST_API_BASE, timeoutMs = 2400 } = {}
) {
  if (!fetchImpl) return { ok: false, reason: 'NO_FETCH' };
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const res = await fetchImpl(`${baseUrl}/leaderboard/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        boardKey,
        playerName: playerName || '神話弈師',
        tacticianId: tacticianId || 'flame_hero',
        mode: mode || 'trial',
        stage,
        victory: Boolean(victory),
        hpLeft: hpLeft ?? 0,
        board: (Array.isArray(board) ? board : []).slice(0, 10).map((u) => ({
          heroId: u.heroId,
          star: u.star ?? 1,
          ascended: Boolean(u.ascended),
        })),
      }),
      signal: ctrl?.signal,
    });
    if (!res.ok) return { ok: false, reason: `HTTP_${res.status}` };
    return await res.json();
  } catch (err) {
    return { ok: false, reason: err?.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_ERROR' };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function fetchLeaderboardTop(
  { boardKey = 'global' } = {},
  { fetchImpl = globalThis.fetch, baseUrl = GHOST_API_BASE, timeoutMs = 2400 } = {}
) {
  if (!fetchImpl) return [];
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const res = await fetchImpl(`${baseUrl}/leaderboard/top?board=${encodeURIComponent(boardKey)}`, {
      method: 'GET',
      signal: ctrl?.signal,
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.entries) ? data.entries : [];
  } catch {
    return [];
  } finally {
    if (timer) clearTimeout(timer);
  }
}
