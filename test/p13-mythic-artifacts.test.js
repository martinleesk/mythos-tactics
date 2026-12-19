import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_RELICS, MYTHIC_ARTIFACTS, RELICS, getItemById, rollMythicArtifact } from '../src/data/relics.js';
import { ITEM_ICON_IDS, renderItemIcon } from '../src/ui/itemIcons.js';
import { applyBlessingToState } from '../src/engine/blessings.js';
import { createInitialGameState } from '../src/engine/economy.js';
import { createCombatSession } from '../src/engine/combat.js';

test('Milestone 1: 20 new high-tier Mythic Artifacts bring total relics to 35, all with custom SVG icons', () => {
  assert.equal(MYTHIC_ARTIFACTS.length, 20);
  assert.equal(RELICS.length, 15);
  assert.equal(ALL_RELICS.length, 35);

  const ids = new Set();
  for (const art of MYTHIC_ARTIFACTS) {
    assert.equal(ids.has(art.id), false, `Duplicate artifact id ${art.id}`);
    ids.add(art.id);
    assert.equal(art.tier, 'artifact');
    assert.ok(getItemById(art.id), `getItemById must resolve ${art.id}`);
    assert.ok(ITEM_ICON_IDS.includes(art.id), `Missing SVG icon for ${art.id}`);
    assert.ok(renderItemIcon(art.id).startsWith('<svg'));
  }

  const rolled = rollMythicArtifact(() => 0.5);
  assert.ok(MYTHIC_ARTIFACTS.some((a) => a.id === rolled.id));
});

test('Milestone 1: Mythic Artifact stats (allStatsPct, damageReductionPct) & Vault Blessing apply cleanly', () => {
  const state = createInitialGameState();
  const prevGold = state.gold;
  const res = applyBlessingToState(state, 'mythic_artifact_vault', { rng: () => 0.1 });
  assert.equal(res.ok, true);
  assert.equal(state.gold, prevGold + 4);
  assert.equal(state.relics.length, 1);

  const base = createCombatSession({
    playerUnits: [{ heroId: 'athena', star: 1, row: 4, col: 3, items: [] }],
    enemyUnits: [{ heroId: 'nezha', star: 1, row: 3, col: 3 }],
  });
  const buffed = createCombatSession({
    playerUnits: [{ heroId: 'athena', star: 1, row: 4, col: 3, items: ['pandora_box', 'yata_mirror'] }],
    enemyUnits: [{ heroId: 'nezha', star: 1, row: 3, col: 3 }],
  });
  assert.ok(buffed.pUnits[0].maxHp > base.pUnits[0].maxHp + 420);
  assert.ok(buffed.pUnits[0].damageReductionPct >= 0.15);
});
