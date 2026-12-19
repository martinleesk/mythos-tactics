import test from 'node:test';
import assert from 'node:assert/strict';
import { HEROES } from '../src/data/heroes.js';
import { PANTHEON_SYNERGIES } from '../src/data/synergies.js';
import { simulateCombat } from '../src/engine/combat.js';
import { HERO_VOICELINES, voice } from '../src/audio/voice.js';
import { sfx } from '../src/audio/sfx.js';

test('Expansion: 6th Pantheon (Babylon) + Izanagi bring roster to 25 heroes with a 5-cost god in every pantheon', () => {
  assert.equal(HEROES.length, 25);
  const pantheons = Object.keys(PANTHEON_SYNERGIES);
  assert.equal(pantheons.length, 6);
  assert.ok(pantheons.includes('babylon'));

  for (const p of pantheons) {
    const inP = HEROES.filter((h) => h.pantheon === p);
    assert.ok(inP.length >= 4, `Pantheon ${p} should have >= 4 heroes`);
    assert.ok(inP.some((h) => h.cost === 5), `Pantheon ${p} must have a 5-cost Legendary God`);
  }
});

test('Expansion: Babylon synergy boosts team damage and awards capped bonus gold on enemy kills', () => {
  const res = simulateCombat({
    playerUnits: [
      { heroId: 'enkidu', star: 2, row: 4, col: 2 },
      { heroId: 'ishtar', star: 2, row: 7, col: 1 },
      { heroId: 'marduk', star: 2, row: 7, col: 3 },
      { heroId: 'gilgamesh', star: 2, row: 4, col: 4 },
    ],
    enemyUnits: [
      { heroId: 'nezha', star: 1, row: 3, col: 2 },
      { heroId: 'anubis', star: 1, row: 3, col: 4 },
    ],
  });
  assert.equal(res.winner, 'player');
  assert.equal(res.playerSynergies.pantheons.babylon.activeTier.count, 4);
  assert.equal(res.babylonBonusGold, 4); // 2 kills * 2 gold (capped at 6)
});

test('Expansion: All 25 heroes have bilingual (zh + ja) voicelines and upgraded commercial SFX methods', () => {
  for (const h of HEROES) {
    const line = HERO_VOICELINES[h.id];
    assert.ok(line?.zh && line?.ja, `Missing bilingual voiceline for ${h.id}`);
  }
  const orig = voice.lang;
  voice.setLang('zh');
  assert.equal(voice.cycleLang(), 'ja');
  assert.equal(voice.cycleLang(), 'off');
  assert.equal(voice.cycleLang(), 'zh');
  voice.setLang(orig);

  assert.equal(typeof sfx.playLegendaryRoll, 'function');
  assert.equal(typeof sfx.playAscend, 'function');
  assert.equal(typeof sfx.playCrit, 'function');
  assert.equal(typeof sfx.playUltimate, 'function');
});
