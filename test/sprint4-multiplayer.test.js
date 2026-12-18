import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  createRoomCode,
  isValidRoomCode,
  createRoomMessage,
  validateRoomMessage,
  mirrorBoardForPvP,
  ROOM_MSG_TYPES,
} from '../src/engine/roomProtocol.js';

test('Sprint 4: mirrorBoardForPvP mirrors player units cleanly into enemy half (8×7 rows 0..3)', () => {
  const playerBoard = [
    { heroId: 'sun_wukong', star: 2, row: 4, col: 1, items: ['thunder_crystal'] },
    { heroId: 'zeus', star: 1, row: 7, col: 5, items: [] },
  ];
  const mirrored = mirrorBoardForPvP(playerBoard);
  assert.equal(mirrored.length, 2);
  assert.deepEqual(
    { row: mirrored[0].row, col: mirrored[0].col, heroId: mirrored[0].heroId, star: mirrored[0].star },
    { row: 3, col: 5, heroId: 'sun_wukong', star: 2 }
  );
  assert.deepEqual(
    { row: mirrored[1].row, col: mirrored[1].col },
    { row: 0, col: 1 }
  );
});

test('Sprint 4: Cloudflare Workers Durable Objects multiplayer server files exist and are valid', () => {
  assert.equal(fs.existsSync('workers/multiplayer/index.js'), true);
  assert.equal(fs.existsSync('workers/multiplayer/wrangler.jsonc'), true);
  const workerSrc = fs.readFileSync('workers/multiplayer/index.js', 'utf8');
  assert.ok(workerSrc.includes('class MythosRoomDO'));
  assert.ok(workerSrc.includes('acceptWebSocket'));

  const code = createRoomCode();
  assert.equal(isValidRoomCode(code), true);
  const msg = createRoomMessage(ROOM_MSG_TYPES.BOARD_SYNC, { board: [] }, { roomCode: code, senderId: 'p1' });
  assert.equal(validateRoomMessage(msg).ok, true);
});
