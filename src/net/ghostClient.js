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
