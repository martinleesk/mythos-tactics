/**
 * 《諸神弈界 Mythos Tactics》雲端聯機與全球非同步幽靈天梯伺服器（Cloudflare Workers + Durable Objects SQLite）
 * - 即時 6 碼房號 WebSocket 聯機：/room/:code
 * - 全球非同步真人幽靈天梯（Async Ghost PvP）：
 *   - POST /ghost/submit  提交玩家當關陣容快照（存入 SQLite，每關保留最新 50 筆）
 *   - GET  /ghost/match?stage=N&exclude=NAME  秒配全球真實玩家同關幽靈陣容
 *   - GET  /ghost/stats   查詢全球幽靈庫存總數
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
  });
}

export class MythosRoomDO {
  constructor(state) {
    this.state = state;
    this.players = new Map(); // senderId -> { senderId, name, ready, board }
    this._sqlReady = false;
  }

  _ensureGhostTable() {
    if (this._sqlReady || !this.state.storage?.sql) return;
    this.state.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS ghost_snapshots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        stage INTEGER NOT NULL,
        player_name TEXT NOT NULL,
        tactician_id TEXT NOT NULL,
        board_json TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_ghost_stage ON ghost_snapshots(stage, created_at DESC);
      CREATE TABLE IF NOT EXISTS leaderboard_runs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        board_key TEXT NOT NULL,
        player_name TEXT NOT NULL,
        tactician_id TEXT NOT NULL,
        mode TEXT NOT NULL,
        stage INTEGER NOT NULL,
        victory INTEGER NOT NULL,
        hp_left INTEGER NOT NULL,
        score INTEGER NOT NULL,
        board_json TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_lb_board_score ON leaderboard_runs(board_key, score DESC, created_at ASC);
    `);
    this._sqlReady = true;
  }

  async fetch(request) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    // === 全球非同步真人幽靈天梯 REST API ===
    if (url.pathname === '/ghost/submit' && request.method === 'POST') {
      this._ensureGhostTable();
      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ ok: false, reason: 'INVALID_JSON' }, 400);
      }
      const stage = Math.max(1, Math.min(20, Math.floor(Number(body?.stage) || 1)));
      const playerName = String(body?.playerName || '無名弈師').trim().slice(0, 24) || '無名弈師';
      const tacticianId = String(body?.tacticianId || 'flame_hero').slice(0, 32);
      const rawBoard = Array.isArray(body?.board) ? body.board.slice(0, 10) : [];
      const cleanBoard = rawBoard
        .filter((u) => u && typeof u.heroId === 'string')
        .map((u) => ({
          heroId: u.heroId.slice(0, 32),
          star: Math.max(1, Math.min(3, Math.floor(Number(u.star) || 1))),
          row: Math.max(0, Math.min(7, Math.floor(Number(u.row) || 4))),
          col: Math.max(0, Math.min(6, Math.floor(Number(u.col) || 0))),
          items: Array.isArray(u.items) ? u.items.slice(0, 3).map((x) => String(x).slice(0, 32)) : [],
        }));

      if (cleanBoard.length === 0) {
        return jsonResponse({ ok: false, reason: 'EMPTY_BOARD' }, 400);
      }

      const now = Date.now();
      this.state.storage.sql.exec(
        'INSERT INTO ghost_snapshots (stage, player_name, tactician_id, board_json, created_at) VALUES (?, ?, ?, ?, ?)',
        stage,
        playerName,
        tacticianId,
        JSON.stringify(cleanBoard),
        now
      );

      // 每關只保留最新 50 筆快照，確保免費額度永久輕盈
      this.state.storage.sql.exec(
        `DELETE FROM ghost_snapshots
         WHERE stage = ? AND id NOT IN (
           SELECT id FROM ghost_snapshots WHERE stage = ? ORDER BY created_at DESC LIMIT 50
         )`,
        stage,
        stage
      );

      const countRow = this.state.storage.sql
        .exec('SELECT COUNT(*) AS cnt FROM ghost_snapshots WHERE stage = ?', stage)
        .toArray()[0];
      return jsonResponse({ ok: true, stage, poolSize: Number(countRow?.cnt || 1) });
    }

    if (url.pathname === '/ghost/match' && request.method === 'GET') {
      this._ensureGhostTable();
      const stage = Math.max(1, Math.min(20, Math.floor(Number(url.searchParams.get('stage')) || 1)));
      const exclude = String(url.searchParams.get('exclude') || '').trim();

      let rows = exclude
        ? this.state.storage.sql
            .exec(
              'SELECT player_name, tactician_id, stage, board_json, created_at FROM ghost_snapshots WHERE stage = ? AND player_name != ? ORDER BY RANDOM() LIMIT 1',
              stage,
              exclude
            )
            .toArray()
        : [];

      if (rows.length === 0) {
        rows = this.state.storage.sql
          .exec(
            'SELECT player_name, tactician_id, stage, board_json, created_at FROM ghost_snapshots WHERE stage = ? ORDER BY RANDOM() LIMIT 1',
            stage
          )
          .toArray();
      }

      if (rows.length === 0) {
        return jsonResponse({ ok: true, ghost: null });
      }

      const r = rows[0];
      return jsonResponse({
        ok: true,
        ghost: {
          playerName: r.player_name,
          tacticianId: r.tactician_id,
          stage: r.stage,
          board: JSON.parse(r.board_json),
          createdAt: r.created_at,
        },
      });
    }

    if (url.pathname === '/ghost/stats' && request.method === 'GET') {
      this._ensureGhostTable();
      const totalRow = this.state.storage.sql.exec('SELECT COUNT(*) AS cnt FROM ghost_snapshots').toArray()[0];
      return jsonResponse({ ok: true, totalSnapshots: Number(totalRow?.cnt || 0) });
    }

    // === 全球 Top 20 榮譽榜 & 每日挑戰排行榜 REST API ===
    if (url.pathname === '/leaderboard/submit' && request.method === 'POST') {
      this._ensureGhostTable();
      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ ok: false, reason: 'INVALID_JSON' }, 400);
      }
      const boardKey = String(body?.boardKey || 'global').trim().slice(0, 24) || 'global';
      const playerName = String(body?.playerName || '無名弈師').trim().slice(0, 24) || '無名弈師';
      const tacticianId = String(body?.tacticianId || 'flame_hero').slice(0, 32);
      const mode = String(body?.mode || 'trial').slice(0, 20);
      const stage = Math.max(1, Math.min(20, Math.floor(Number(body?.stage) || 1)));
      const victory = body?.victory ? 1 : 0;
      const hpLeft = Math.max(0, Math.min(100, Math.floor(Number(body?.hpLeft) || 0)));
      const score = stage * 100 + (victory ? 500 : 0) + hpLeft;
      const rawBoard = Array.isArray(body?.board) ? body.board.slice(0, 10) : [];
      const cleanBoard = rawBoard
        .filter((u) => u && typeof u.heroId === 'string')
        .map((u) => ({
          heroId: u.heroId.slice(0, 32),
          star: Math.max(1, Math.min(3, Math.floor(Number(u.star) || 1))),
          ascended: Boolean(u.ascended),
        }));

      const now = Date.now();
      this.state.storage.sql.exec(
        'INSERT INTO leaderboard_runs (board_key, player_name, tactician_id, mode, stage, victory, hp_left, score, board_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        boardKey,
        playerName,
        tacticianId,
        mode,
        stage,
        victory,
        hpLeft,
        score,
        JSON.stringify(cleanBoard),
        now
      );
      this.state.storage.sql.exec(
        `DELETE FROM leaderboard_runs
         WHERE board_key = ? AND id NOT IN (
           SELECT id FROM leaderboard_runs WHERE board_key = ? ORDER BY score DESC, created_at ASC LIMIT 100
         )`,
        boardKey,
        boardKey
      );
      return jsonResponse({ ok: true, score, boardKey });
    }

    if (url.pathname === '/leaderboard/top' && request.method === 'GET') {
      this._ensureGhostTable();
      const boardKey = String(url.searchParams.get('board') || 'global').trim().slice(0, 24) || 'global';
      const rows = this.state.storage.sql
        .exec(
          'SELECT player_name, tactician_id, mode, stage, victory, hp_left, score, board_json, created_at FROM leaderboard_runs WHERE board_key = ? ORDER BY score DESC, created_at ASC LIMIT 20',
          boardKey
        )
        .toArray();
      return jsonResponse({
        ok: true,
        boardKey,
        entries: rows.map((r, i) => ({
          rank: i + 1,
          playerName: r.player_name,
          tacticianId: r.tactician_id,
          mode: r.mode,
          stage: r.stage,
          victory: Boolean(r.victory),
          hpLeft: r.hp_left,
          score: r.score,
          board: JSON.parse(r.board_json),
          createdAt: r.created_at,
        })),
      });
    }

    // === 即時 6 碼房號 WebSocket 聯機 ===
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Mythos Tactics WebSocket Room Ready', { status: 200, headers: CORS_HEADERS });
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
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const url = new URL(request.url);
    if (url.pathname.startsWith('/ghost/') || url.pathname.startsWith('/leaderboard/')) {
      const globalId = env.MYTHOS_ROOMS.idFromName('GLOBAL_GHOST_LADDER');
      return env.MYTHOS_ROOMS.get(globalId).fetch(request);
    }
    const match = url.pathname.match(/^\/room\/([A-HJ-NP-Z2-9]{6})$/i);
    if (!match) {
      return new Response(
        'Mythos Tactics Multiplayer & Async Ghost PvP Worker Ready',
        { status: 200, headers: CORS_HEADERS }
      );
    }
    const roomCode = match[1].toUpperCase();
    const id = env.MYTHOS_ROOMS.idFromName(roomCode);
    return env.MYTHOS_ROOMS.get(id).fetch(request);
  },
};
