import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { HEROES } from '../src/data/heroes.js';
import {
  calculateSynergies,
  createTournamentState,
  getTournamentOpponent,
  resolveTournamentRound,
  simulateCombat,
} from '../src/engine/index.js';

const root = resolve(import.meta.dirname, '..');

function makeSeededRng(seed = 777) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test('Takamagahara (Japanese) pantheon has 4 heroes and activates 2/4 synergy', () => {
  const jpHeroes = HEROES.filter((h) => h.pantheon === 'japanese');
  assert.ok(jpHeroes.length >= 4);

  const ids = jpHeroes.map((h) => h.id).sort();
  assert.ok(ids.includes('amaterasu') && ids.includes('izanagi') && ids.includes('orochi') && ids.includes('susanoo') && ids.includes('tsukuyomi'));

  const syn2 = calculateSynergies([{ heroId: 'orochi' }, { heroId: 'susanoo' }]);
  assert.equal(syn2.pantheons.japanese.tierIndex, 1);

  const syn4 = calculateSynergies(jpHeroes.map((h) => ({ heroId: h.id })));
  assert.equal(syn4.pantheons.japanese.tierIndex, 3);
  assert.equal(syn4.pantheons.japanese.activeTier.armorPenPct, 0.5);

  const sim = simulateCombat({
    playerUnits: [
      { heroId: 'orochi', star: 2, row: 3, col: 2 },
      { heroId: 'susanoo', star: 2, row: 3, col: 3 },
      { heroId: 'tsukuyomi', star: 2, row: 5, col: 1 },
      { heroId: 'amaterasu', star: 2, row: 5, col: 4 },
    ],
    enemyUnits: [
      { heroId: 'anubis', star: 1, row: 2, col: 2 },
      { heroId: 'valkyrie', star: 1, row: 2, col: 3 },
    ],
    rng: makeSeededRng(101),
  });
  assert.equal(sim.winner, 'player');
});

test('10-player AI tournament pairs opponents, simulates AI rounds, and crowns a winner', () => {
  const rng = makeSeededRng(2026);
  const tournament = createTournamentState({ rng });

  assert.equal(tournament.players.length, 10);
  assert.equal(tournament.players.filter((p) => !p.isHuman).length, 9);
  assert.ok(getTournamentOpponent(tournament));

  let safety = 0;
  let lastRes = null;
  while (!tournament.finished && safety < 40) {
    safety += 1;
    lastRes = resolveTournamentRound(tournament, {
      playerWon: true,
      remainingPlayerUnits: 4,
      rng,
    });
  }

  assert.equal(tournament.finished, true);
  assert.equal(tournament.winnerId, 'player');
  assert.equal(lastRes.humanPlacement, 1);
  assert.equal(tournament.players.filter((p) => p.alive).length, 1);
});

test('GLB model pipeline exists and enforces <= 300 KB per .glb budget', () => {
  assert.equal(existsSync(resolve(root, 'src/render3d/modelLoader.js')), true);
  assert.equal(existsSync(resolve(root, 'assets/models/manifest.json')), true);

  const manifest = JSON.parse(readFileSync(resolve(root, 'assets/models/manifest.json'), 'utf8'));
  assert.equal(manifest.maxSizeBytes, 300 * 1024);

  const modelsDir = resolve(root, 'assets/models');
  for (const file of readdirSync(modelsDir)) {
    if (file.endsWith('.glb')) {
      const size = statSync(resolve(modelsDir, file)).size;
      assert.equal(size <= 300 * 1024, true, `${file} exceeds 300 KB budget (${size} bytes)`);
    }
  }
});
