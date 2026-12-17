/**
 * 多人即時房間對戰訊息協定與房號工具（供未來 Cloudflare Durable Objects / PartyKit 伺服器與前端共用）
 * 純邏輯模組：禁止存取 DOM 或 Three.js
 */

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 排除易混淆字元 I/O/0/1

export const ROOM_MSG_TYPES = Object.freeze({
  JOIN_ROOM: 'JOIN_ROOM',
  READY_TOGGLE: 'READY_TOGGLE',
  BOARD_SYNC: 'BOARD_SYNC',
  ROUND_START: 'ROUND_START',
  ROOM_SNAPSHOT: 'ROOM_SNAPSHOT',
});

export function createRoomCode({ length = 6, rng = Math.random } = {}) {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += ROOM_ALPHABET[Math.floor(rng() * ROOM_ALPHABET.length)];
  }
  return code;
}

export function isValidRoomCode(code) {
  return typeof code === 'string' && /^[A-HJ-NP-Z2-9]{6}$/.test(code);
}

export function createRoomMessage(type, payload = {}, { roomCode, senderId, timestamp = Date.now() } = {}) {
  if (!ROOM_MSG_TYPES[type]) {
    throw new Error(`Unknown room message type: ${type}`);
  }
  return {
    v: 1,
    type,
    roomCode,
    senderId,
    timestamp,
    payload,
  };
}

export function validateRoomMessage(msg) {
  if (!msg || typeof msg !== 'object') {
    return { ok: false, reason: 'INVALID_OBJECT' };
  }
  if (msg.v !== 1) {
    return { ok: false, reason: 'UNSUPPORTED_VERSION' };
  }
  if (!ROOM_MSG_TYPES[msg.type]) {
    return { ok: false, reason: 'UNKNOWN_TYPE' };
  }
  if (!isValidRoomCode(msg.roomCode)) {
    return { ok: false, reason: 'INVALID_ROOM_CODE' };
  }
  if (typeof msg.senderId !== 'string' || msg.senderId.trim().length === 0) {
    return { ok: false, reason: 'MISSING_SENDER' };
  }
  return { ok: true };
}

/**
 * 將對手的己方陣容（row 3..5）鏡像翻轉至敵方半場（row 0..2），供雙人同步 PvP 戰鬥使用
 */
export function mirrorBoardForPvP(units = [], rows = 6, cols = 6) {
  return units.map((u) => ({
    heroId: u.heroId,
    star: u.star ?? 1,
    items: Array.isArray(u.items) ? [...u.items] : [],
    row: Math.max(0, Math.min(rows - 1, rows - 1 - (u.row ?? 3))),
    col: Math.max(0, Math.min(cols - 1, cols - 1 - (u.col ?? 0))),
  }));
}
