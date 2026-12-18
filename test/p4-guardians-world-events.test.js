import test from 'node:test';
import assert from 'node:assert/strict';
import { TACTICIANS } from '../src/data/tacticians.js';
import { WORLD_EVENTS, rollWorldEvent } from '../src/data/worldEvents.js';
import { aggregateBlessingModifiers } from '../src/engine/blessings.js';
import { createCombatSession } from '../src/engine/combat.js';

test('Breakthrough A: All 8 Guardians have distinct named perks that apply to combat & economy modifiers', () => {
  assert.equal(TACTICIANS.length, 8);
  for (const t of TACTICIANS) {
    assert.ok(t.perkName && t.perkDesc && t.perk, `Guardian ${t.id} must define perk`);
  }

  const astralMods = aggregateBlessingModifiers([], { tacticianId: 'astral_spirit' });
  assert.equal(astralMods.freeRerollPerRound, 1);

  const flameMods = aggregateBlessingModifiers([], { tacticianId: 'flame_hero' });
  assert.equal(flameMods.goldPerRound, 1);
  assert.equal(flameMods.teamAtkPct, 0.1);

  const session = createCombatSession({
    playerUnits: [{ instanceId: 1, heroId: 'nezha', star: 1, row: 4, col: 2 }],
    enemyUnits: [{ heroId: 'nezha', star: 1, row: 1, col: 2 }],
    tacticianId: 'sword_maiden',
    rng: () => 0.5,
  });
  assert.ok(session.pUnits[0].shield >= 160);
});

test('Breakthrough D: 6 Mythic World Events roll cleanly and stack with Guardian perks in combat', () => {
  assert.equal(WORLD_EVENTS.length, 6);
  const picked = rollWorldEvent(() => 0.5);
  assert.ok(picked && picked.id && picked.name);

  const mods = aggregateBlessingModifiers([], {
    tacticianId: 'moon_fox',
    worldEventId: 'rapid_overtime',
  });
  assert.ok(mods.teamAttackSpeedPct >= 0.31);
  assert.equal(mods.teamManaPerSec, 4);
});
