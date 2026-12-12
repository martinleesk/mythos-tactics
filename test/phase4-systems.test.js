import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  createRoomCode,
  createRoomMessage,
  isValidRoomCode,
  ROOM_MSG_TYPES,
  validateRoomMessage,
} from '../src/engine/index.js';

const root = resolve(import.meta.dirname, '..');

test('PWA manifest, service worker, icon, and multiplayer RFC exist and are valid', () => {
  const required = [
    'manifest.webmanifest',
    'sw.js',
    'assets/icons/icon.svg',
    'docs/MULTIPLAYER-RFC.md',
  ];
  for (const rel of required) {
    assert.equal(existsSync(resolve(root, rel)), true, `Expected ${rel} to exist`);
  }

  const manifest = JSON.parse(readFileSync(resolve(root, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.match(manifest.name, /Mythos Tactics/);
  assert.equal(Array.isArray(manifest.icons) && manifest.icons.length >= 1, true);
});

test('roomProtocol generates unambiguous 6-char room codes and validates messages', () => {
  const code = createRoomCode();
  assert.equal(code.length, 6);
  assert.equal(isValidRoomCode(code), true);
  assert.equal(isValidRoomCode('000OOO'), false); // excludes 0 and O

  const msg = createRoomMessage(
    ROOM_MSG_TYPES.BOARD_SYNC,
    { board: [] },
    { roomCode: code, senderId: 'player_1' }
  );
  assert.equal(validateRoomMessage(msg).ok, true);
  assert.equal(validateRoomMessage({ ...msg, v: 99 }).ok, false);
  assert.equal(validateRoomMessage({ ...msg, roomCode: 'BAD' }).ok, false);
});
