/**
 * 《諸神弈界 Mythos Tactics》多人即時聯機房間伺服器（Cloudflare Workers + Durable Objects）
 * 支援 6 碼房號 WebSocket 連線（/room/:code）、即時玩家名單同步、準備狀態與棋盤陣容同步
 * 部署指令：cd workers/multiplayer && npx wrangler deploy
 */

export class MythosRoomDO {
  constructor(state) {
    this.state = state;
    this.players = new Map(); // senderId -> { senderId, name, ready, board }
  }

  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Mythos Tactics WebSocket Room Ready', { status: 200 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.state.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, raw) {
    let msg;
    try {
      msg = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw));
    } catch {
      return;
    }
    if (!msg || msg.v !== 1 || !msg.senderId) return;

    ws.serializeAttachment({ senderId: msg.senderId, roomCode: msg.roomCode });

    if (msg.type === 'JOIN_ROOM') {
      this.players.set(msg.senderId, {
        senderId: msg.senderId,
        name: msg.payload?.name || '神話弈師',
        ready: false,
        board: [],
      });
      this._broadcastSnapshot(msg.roomCode);
    } else if (msg.type === 'READY_TOGGLE') {
      const p = this.players.get(msg.senderId);
      if (p) {
        p.ready = Boolean(msg.payload?.ready);
        this._broadcastSnapshot(msg.roomCode);
      }
    } else if (msg.type === 'BOARD_SYNC') {
      const p = this.players.get(msg.senderId);
      if (p) p.board = Array.isArray(msg.payload?.board) ? msg.payload.board : [];
      this._broadcastRaw(msg);
      this._broadcastSnapshot(msg.roomCode);
    } else if (msg.type === 'ROUND_START') {
      this._broadcastRaw(msg);
    }
  }

  webSocketClose(ws) {
    const att = ws.deserializeAttachment?.();
    if (att?.senderId) {
      this.players.delete(att.senderId);
      this._broadcastSnapshot(att.roomCode || 'ROOM00');
    }
  }

  _broadcastSnapshot(roomCode) {
    const snapshot = {
      v: 1,
      type: 'ROOM_SNAPSHOT',
      roomCode,
      senderId: 'server',
      timestamp: Date.now(),
      payload: { players: [...this.players.values()] },
    };
    this._broadcastRaw(snapshot);
  }

  _broadcastRaw(obj) {
    const text = JSON.stringify(obj);
    for (const sock of this.state.getWebSockets()) {
      try { sock.send(text); } catch {}
    }
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const match = url.pathname.match(/^\/room\/([A-HJ-NP-Z2-9]{6})$/i);
    if (!match) {
      return new Response('Mythos Tactics Multiplayer Worker — connect via /room/<6-CHAR-CODE>', { status: 200 });
    }
    const roomCode = match[1].toUpperCase();
    const id = env.MYTHOS_ROOMS.idFromName(roomCode);
    return env.MYTHOS_ROOMS.get(id).fetch(request);
  },
};
