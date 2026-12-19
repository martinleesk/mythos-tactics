import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('Wave B: heroFactory uses sculpted LatheGeometry cuirass, curved animated capePivot, and crisp 1.038 outline', () => {
  const src = fs.readFileSync(new URL('../src/render3d/heroFactory.js', import.meta.url), 'utf8');
  assert.match(src, /new THREE\.LatheGeometry\(cuirassPts/);
  assert.match(src, /const capePivot = new THREE\.Group\(\)/);
  assert.match(src, /outline\.scale\.setScalar\(1\.038\)/);
  assert.match(src, /capePivot,/);

  const mainSrc = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(mainSrc, /capePivot\.rotation\.x/);
});

test('Wave B: VfxManager implements 3-stage cast telegraph, impact shockwaves, custom Loki & Anubis ults, and .dispose()', () => {
  const src = fs.readFileSync(new URL('../src/render3d/vfx.js', import.meta.url), 'utf8');
  assert.match(src, /_spawnCastTelegraph\(/);
  assert.match(src, /_spawnImpactShockwave\(/);
  assert.match(src, /if \(heroId === 'loki'\)/);
  assert.match(src, /if \(heroId === 'anubis'\)/);
  assert.match(src, /IcosahedronGeometry/);
  assert.match(src, /disposeObject3D/);
});
