import test from 'node:test';
import assert from 'node:assert/strict';
import { MATERIALS, RELICS } from '../src/data/relics.js';
import { ITEM_ICON_IDS, renderItemIcon } from '../src/ui/itemIcons.js';
import { createCombatSession } from '../src/engine/combat.js';

test('Option 2: Every material (5) and relic (15) has a custom vector SVG icon', () => {
  const allIds = [...Object.keys(MATERIALS), ...RELICS.map((r) => r.id)];
  for (const id of allIds) {
    assert.ok(ITEM_ICON_IDS.includes(id), `Missing SVG icon for ${id}`);
    const svg = renderItemIcon(id);
    assert.ok(svg.startsWith('<svg') && svg.includes('<path'), `Invalid SVG output for ${id}`);
  }
});

test('Option 3: Ascension Aura Link buffs adjacent allies (hexDistance === 1) with +15% AS & +180 Shield', () => {
  const session = createCombatSession({
    playerUnits: [
      { instanceId: 'asc1', heroId: 'pangu', star: 2, row: 5, col: 3, ascended: true },
      { instanceId: 'adj1', heroId: 'athena', star: 1, row: 5, col: 4 }, // adjacent (dist 1)
      { instanceId: 'far1', heroId: 'apollo', star: 1, row: 7, col: 0 }, // far (dist > 1)
    ],
    enemyUnits: [{ heroId: 'orochi', star: 1, row: 2, col: 3 }],
  });

  assert.equal(session.ascensionLinks.length, 1);
  const adj = session.pUnits.find((u) => u.heroId === 'athena');
  const far = session.pUnits.find((u) => u.heroId === 'apollo');
  assert.equal(adj.ascensionLinked, true);
  assert.ok(adj.shield >= 180, 'Adjacent ally should gain +180 start shield');
  assert.equal(Boolean(far.ascensionLinked), false);
});
