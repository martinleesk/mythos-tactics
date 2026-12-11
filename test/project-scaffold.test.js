import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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
