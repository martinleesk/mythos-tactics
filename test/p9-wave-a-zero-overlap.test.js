import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  allocateSkillCalloutPosition,
  resolveFloatingBarOverlaps,
} from '../src/ui/hud.js';

test('Wave A: resolveFloatingBarOverlaps separates stacked melee HP bars cleanly with zero overlap', () => {
  const crowded = [
    { id: 'u1', x: 500, y: 300 },
    { id: 'u2', x: 505, y: 302 },
    { id: 'u3', x: 510, y: 304 },
    { id: 'u4', x: 502, y: 306 },
  ];
  const resolved = resolveFloatingBarOverlaps(crowded, { width: 66, height: 24, minTop: 58 });
  assert.equal(resolved.length, 4);

  for (let i = 0; i < resolved.length; i += 1) {
    assert.ok(resolved[i].y >= 58, 'Bar must stay below top HUD bar');
    for (let j = i + 1; j < resolved.length; j += 1) {
      const overlapX = Math.abs(resolved[i].x - resolved[j].x) < 66;
      const overlapY = Math.abs(resolved[i].y - resolved[j].y) < 24;
      assert.equal(overlapX && overlapY, false, `Bars ${i} and ${j} must not overlap`);
    }
  }
});

test('Wave A: allocateSkillCalloutPosition staggers simultaneous skill names into distinct lanes', () => {
  const active = [];
  for (let i = 0; i < 4; i += 1) {
    const pos = allocateSkillCalloutPosition(600, 260, active, { width: 112, height: 26, minTop: 64 });
    for (const prev of active) {
      const overlapX = Math.abs(pos.x - prev.x) < 112;
      const overlapY = Math.abs(pos.y - prev.y) < 26;
      assert.equal(overlapX && overlapY, false, 'Simultaneous skill names must never overlap');
    }
    active.push(pos);
  }
});

test('Wave A: CSS enforces Top-Center Ult Cut-in safe band, golden portrait framing, and shop-open clearance', () => {
  const css = fs.readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(css, /cutinTopCenter/);
  assert.match(css, /object-position:\s*50%\s*18%/);
  assert.match(css, /body\.shop-open\s+#hero-inspector/);
});
