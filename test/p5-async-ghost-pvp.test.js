import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  fetchGhostOpponent,
  serializeBoardForGhost,
  submitGhostSnapshot,
} from '../src/net/ghostClient.js';

test('Breakthrough B: Cloudflare Worker implements SQLite Async Ghost PvP endpoints and CORS', () => {
  const src = fs.readFileSync(new URL('../workers/multiplayer/index.js', import.meta.url), 'utf8');
  assert.match(src, /\/ghost\/submit/);
  assert.match(src, /\/ghost\/match/);
  assert.match(src, /CREATE TABLE IF NOT EXISTS ghost_snapshots/);
  assert.match(src, /Access-Control-Allow-Origin/);
});

test('Breakthrough B: ghostClient serializes board, fetches & mirrors opponent, and degrades gracefully offline', async () => {
  const serialized = serializeBoardForGhost([
    { instanceId: 1, heroId: 'pangu', star: 2, row: 4, col: 2, items: ['golden_cudgel'] },
  ]);
  assert.equal(serialized.length, 1);
  assert.equal(serialized[0].heroId, 'pangu');

  const mockFetch = async (url, opts) => {
    if (url.includes('/ghost/submit')) {
      const body = JSON.parse(opts.body);
      assert.equal(body.stage, 3);
      return { ok: true, json: async () => ({ ok: true, poolSize: 1 }) };
    }
    return {
      ok: true,
      json: async () => ({
        ok: true,
        ghost: {
          playerName: 'HongKongEO',
          tacticianId: 'sword_maiden',
          stage: 3,
          board: [{ heroId: 'apollo', star: 2, row: 5, col: 1, items: [] }],
        },
      }),
    };
  };

  const sub = await submitGhostSnapshot(
    { stage: 3, playerName: 'Martin', tacticianId: 'flame_hero', board: serialized },
    { fetchImpl: mockFetch }
  );
  assert.equal(sub.ok, true);

  const opp = await fetchGhostOpponent({ stage: 3, excludePlayer: 'Martin' }, { fetchImpl: mockFetch });
  assert.equal(opp.playerName, 'HongKongEO');
  assert.equal(opp.mirroredUnits.length, 1);
  assert.ok(opp.mirroredUnits[0].row < 3, 'Mirrored opponent unit must be in enemy rows 0..2');

  // Offline / network failure returns null cleanly without throwing
  const offline = await fetchGhostOpponent(
    { stage: 3 },
    { fetchImpl: async () => { throw new Error('offline'); } }
  );
  assert.equal(offline, null);
});
