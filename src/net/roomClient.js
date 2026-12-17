/**
 * 雙通道多人聯機房間用戶端（RoomClient）
 * - 有填入 Cloudflare Workers WebSocket URL（wss://...）時：走真正跨裝置即時 WebSocket 房間
 * - 未填伺服器時：自動降級至原生 BroadcastChannel 跨分頁即時聯機（開兩個分頁即刻實測真人 PvP 同步！）
 */

import {
  createRoomMessage,
  isValidRoomCode,
  ROOM_MSG_TYPES,
  validateRoomMessage,
} from '../engine/roomProtocol.js';

export class RoomClient {
  constructor({ onSnapshot, onBoardSync, onRoundStart, onStatus } = {}) {
    this.onSnapshot = onSnapshot;
    this.onBoardSync = onBoardSync;
    this.onRoundStart = onRoundStart;
    this.onStatus = onStatus;

    this.senderId = `p_${Math.random().toString(36).slice(2, 8)}`;
    this.playerName = '神話弈師';
    this.roomCode = null;
    this.ws = null;
    this.bc = null;
    this.localPlayers = new Map();
    this.connected = false;
  }

  connect({ roomCode, playerName = '神話弈師', serverUrl = '' }) {
    this.disconnect();
    const code = String(roomCode || '').trim().toUpperCase();
    if (!isValidRoomCode(code)) {
      this.onStatus?.('房號格式須為 6 位有效英數碼（不含 I/O/0/1）');
      return false;
    }

    this.roomCode = code;
    this.playerName = playerName.trim() || '神話弈師';
    this.localPlayers.clear();

    const cleanUrl = String(serverUrl || '').trim().replace(/\/+$/, '');
    if (cleanUrl && /^wss?:\/\//i.test(cleanUrl)) {
      const wsUrl = `${cleanUrl}/room/${code}`;
      this.onStatus?.(`正在連線至聯機伺服器 ${code}...`);
      const ws = new WebSocket(wsUrl);
      this.ws = ws;
      ws.addEventListener('open', () => {
        this.connected = true;
        this.onStatus?.(`✅ 已連上雲端聯機房 [${code}]`);
        this._send(ROOM_MSG_TYPES.JOIN_ROOM, { name: this.playerName });
      });
      ws.addEventListener('message', (e) => {
        try { this._handleIncoming(JSON.parse(e.data)); } catch {}
      });
      ws.addEventListener('close', () => {
        this.connected = false;
        this.onStatus?.('連線已中斷');
      });
      ws.addEventListener('error', () => {
        this.onStatus?.('無法連上 WebSocket 伺服器，請檢查網址或改用同機跨分頁模式');
      });
      return true;
    }

    // 零伺服器跨分頁即時聯機（BroadcastChannel）
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(`mythos_room_${code}`);
      this.bc = bc;
      this.connected = true;
      this.localPlayers.set(this.senderId, {
        senderId: this.senderId,
        name: this.playerName,
        ready: false,
        board: [],
      });
      bc.onmessage = (e) => this._handleIncoming(e.data);
      this._send(ROOM_MSG_TYPES.JOIN_ROOM, { name: this.playerName });
      this.onSnapshot?.([...this.localPlayers.values()]);
      this.onStatus?.(`✅ 已建立本機跨分頁聯機房 [${code}]（開新分頁輸入同一房號即可對戰！）`);
      return true;
    }

    this.onStatus?.('瀏覽器不支援即時聯機通道');
    return false;
  }

  _send(type, payload) {
    if (!this.roomCode) return;
    const msg = createRoomMessage(type, payload, {
      roomCode: this.roomCode,
      senderId: this.senderId,
    });
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    } else if (this.bc) {
      this.bc.postMessage(msg);
    }
  }

  _handleIncoming(msg) {
    const check = validateRoomMessage(msg);
    if (!check.ok || msg.roomCode !== this.roomCode) return;

    if (msg.type === ROOM_MSG_TYPES.ROOM_SNAPSHOT) {
      this.onSnapshot?.(msg.payload?.players ?? []);
      return;
    }

    if (msg.type === ROOM_MSG_TYPES.JOIN_ROOM && this.bc) {
      const isNew = !this.localPlayers.has(msg.senderId);
      this.localPlayers.set(msg.senderId, {
        senderId: msg.senderId,
        name: msg.payload?.name || '神話弈師',
        ready: false,
        board: [],
      });
      if (isNew) {
        // 回覆自己的加入訊息讓新分頁同步見到自己
        this._send(ROOM_MSG_TYPES.JOIN_ROOM, { name: this.playerName });
      }
      this.onSnapshot?.([...this.localPlayers.values()]);
      return;
    }

    if (msg.type === ROOM_MSG_TYPES.READY_TOGGLE && this.bc) {
      const p = this.localPlayers.get(msg.senderId);
      if (p) p.ready = Boolean(msg.payload?.ready);
      this.onSnapshot?.([...this.localPlayers.values()]);
      return;
    }

    if (msg.type === ROOM_MSG_TYPES.BOARD_SYNC) {
      if (this.bc) {
        const p = this.localPlayers.get(msg.senderId);
        if (p) p.board = msg.payload?.board ?? [];
      }
      if (msg.senderId !== this.senderId) {
        this.onBoardSync?.({ senderId: msg.senderId, board: msg.payload?.board ?? [] });
      }
      return;
    }

    if (msg.type === ROOM_MSG_TYPES.ROUND_START) {
      this.onRoundStart?.(msg.payload ?? {});
    }
  }

  setReady(ready) {
    if (this.bc) {
      const me = this.localPlayers.get(this.senderId);
      if (me) me.ready = Boolean(ready);
      this.onSnapshot?.([...this.localPlayers.values()]);
    }
    this._send(ROOM_MSG_TYPES.READY_TOGGLE, { ready: Boolean(ready) });
  }

  syncBoard(board) {
    const compact = board.map((u) => ({
      heroId: u.heroId,
      star: u.star,
      row: u.row,
      col: u.col,
      items: u.items ?? [],
    }));
    this._send(ROOM_MSG_TYPES.BOARD_SYNC, { board: compact });
  }

  triggerRoundStart(round) {
    this._send(ROOM_MSG_TYPES.ROUND_START, { round });
  }

  disconnect() {
    if (this.ws) {
      try { this.ws.close(); } catch {}
      this.ws = null;
    }
    if (this.bc) {
      try { this.bc.close(); } catch {}
      this.bc = null;
    }
    this.connected = false;
    this.roomCode = null;
    this.localPlayers.clear();
  }
}
