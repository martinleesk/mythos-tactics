import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

test('required project scaffold files exist', () => {
  const requiredFiles = [
    'AGENTS.md',
    'docs/GDD.md',
    'docs/ROADMAP.md',
    'package.json',
    '.nojekyll',
  ];

  for (const relPath of requiredFiles) {
    assert.equal(
      existsSync(resolve(root, relPath)),
      true,
      `Expected ${relPath} to exist`
    );
  }
});

test('package.json is configured for zero-build ESM and node --test', () => {
  const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
  assert.equal(pkg.name, 'mythos-tactics');
  assert.equal(pkg.type, 'module');
  assert.equal(pkg.scripts?.test, 'node --test');
});

test('core design and governance docs are non-empty and properly titled', () => {
  const gdd = readFileSync(resolve(root, 'docs/GDD.md'), 'utf8');
  const agents = readFileSync(resolve(root, 'AGENTS.md'), 'utf8');
  const roadmap = readFileSync(resolve(root, 'docs/ROADMAP.md'), 'utf8');

  assert.match(gdd, /Mythos Tactics/);
  assert.match(gdd, /神裔共鳴/);
  assert.match(agents, /AGENTS\.md/);
  assert.match(roadmap, /Phase 0/);
  assert.match(roadmap, /Phase 1/);
  assert.match(roadmap, /Phase 2/);
});

test('Phase 1 playable 3D files exist and obey AGENTS.md guardrails', () => {
  const playableFiles = [
    'index.html',
    'styles.css',
    'src/main.js',
    'src/render3d/arena.js',
    'src/render3d/heroFactory.js',
    'src/render3d/vfx.js',
    'src/audio/sfx.js',
    'src/ui/hud.js',
  ];
  for (const relPath of playableFiles) {
    assert.equal(existsSync(resolve(root, relPath)), true, `Expected ${relPath} to exist`);
  }

  // 效能紅線：setPixelRatio 上限 <= 2 且 VFX 必須呼叫 .dispose()
  const arenaSrc = readFileSync(resolve(root, 'src/render3d/arena.js'), 'utf8');
  assert.match(arenaSrc, /setPixelRatio\s*\(\s*Math\.min\([^)]*,\s*2\s*\)\s*\)/);

  const vfxSrc = readFileSync(resolve(root, 'src/render3d/vfx.js'), 'utf8');
  assert.match(vfxSrc, /\.dispose\(\)/);

  // 分層紅線：src/engine/ 禁止存取 DOM 或 Three.js
  const engineDir = resolve(root, 'src/engine');
  for (const file of readdirSync(engineDir)) {
    const code = readFileSync(resolve(engineDir, file), 'utf8');
    assert.doesNotMatch(code, /\bfrom\s+['"]three['"]/, `${file} must not import three`);
    assert.doesNotMatch(code, /\bdocument\./, `${file} must not access document`);
    assert.doesNotMatch(code, /\bwindow\./, `${file} must not access window`);
  }
});
