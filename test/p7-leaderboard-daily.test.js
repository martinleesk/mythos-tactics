import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  createSeededRng,
  fetchLeaderboardTop,
  getDailyChallengeKey,
  submitLeaderboardRun,
} from '../src/net/ghostClient.js';

test('Phase2-3: Cloudflare Worker implements SQLite Leaderboard Top 20 endpoints', () => {
  const src = fs.readFileSync(new URL('../workers/multiplayer/index.js', import.meta.url), 'utf8');
  assert.match(src, /CREATE TABLE IF NOT EXISTS leaderboard_runs/);
  assert.match(src, /\/leaderboard\/submit/);
  assert.match(src, /\/leaderboard\/top/);
});

test('Phase2-3: Daily Challenge seeded RNG is deterministic per calendar day and Leaderboard client works cleanly', async () => {
  const key = getDailyChallengeKey(new Date('2026-12-19T00:30:00+08:00'));
  assert.equal(key, '2026-12-19');

  const rngA = createSeededRng(`mythos-daily-${key}`);
  const rngB = createSeededRng(`mythos-daily-${key}`);
  const rngNext = createSeededRng('mythos-daily-2026-12-20');
  const seqA = [rngA(), rngA(), rngA()];
  const seqB = [rngB(), rngB(), rngB()];
  assert.deepEqual(seqA, seqB);
  assert.notEqual(seqA[0], rngNext());

  const mockFetch = async (url, opts) => {
    if (url.includes('/leaderboard/submit')) {
      const body = JSON.parse(opts.body);
      assert.equal(body.boardKey, 'global');
      return { ok: true, json: async () => ({ ok: true, score: 1580 }) };
    }
    return {
      ok: true,
      json: async () => ({
        ok: true,
        entries: [{ rank: 1, playerName: 'Martin', score: 1580, stage: 10, victory: true, hpLeft: 80, board: [] }],
      }),
    };
  };

  const sub = await submitLeaderboardRun(
    { boardKey: 'global', playerName: 'Martin', tacticianId: 'flame_hero', mode: 'daily', stage: 10, victory: true, hpLeft: 80, board: [] },
    { fetchImpl: mockFetch }
  );
  assert.equal(sub.ok, true);

  const top = await fetchLeaderboardTop({ boardKey: 'global' }, { fetchImpl: mockFetch });
  assert.equal(top.length, 1);
  assert.equal(top[0].playerName, 'Martin');
});
