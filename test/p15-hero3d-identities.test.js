import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { HEROES } from '../src/data/heroes.js';

const HERO_FACTORY_PATH = path.resolve(process.cwd(), 'src/render3d/heroFactory.js');

test('Plan A: all 80 heroes have bespoke 3D identity sculpting and palette in heroFactory.js', () => {
  const src = fs.readFileSync(HERO_FACTORY_PATH, 'utf8');
  assert.equal(HEROES.length, 80, 'Expected 80 heroes in HEROES roster');

  const styleMatches = new Set([...src.matchAll(/^\s{2}([a-z0-9_]+):\s*\{\s*armor:/gm)].map((m) => m[1]));
  const identityCases = new Set([...src.matchAll(/case '([a-z0-9_]+)':/g)].map((m) => m[1]));

  const missingStyles = HEROES.filter((h) => !styleMatches.has(h.id)).map((h) => h.id);
  const missingIdentities = HEROES.filter((h) => !identityCases.has(h.id)).map((h) => h.id);

  assert.deepEqual(missingStyles, [], `Heroes missing HERO_STYLE entry: ${missingStyles.join(', ')}`);
  assert.deepEqual(missingIdentities, [], `Heroes missing bespoke decorateHeroIdentity case: ${missingIdentities.join(', ')}`);
});
