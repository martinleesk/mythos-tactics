import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('Tactician3D API Guard: every tactician.<method>() called by src/main.js is defined on Tactician3D', () => {
  const mainSrc = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const tacSrc = fs.readFileSync(new URL('../src/render3d/tactician.js', import.meta.url), 'utf8');

  const called = new Set();
  for (const m of mainSrc.matchAll(/\btactician\.([a-zA-Z0-9_]+)\s*\(/g)) {
    called.add(m[1]);
  }
  assert.ok(called.size >= 5, 'Expected main.js to invoke Tactician3D methods');

  const missing = [...called].filter((method) => !new RegExp(`\\b${method}\\s*\\(`).test(tacSrc));
  assert.deepEqual(missing, [], `Tactician3D is missing methods called by main.js: ${missing.join(', ')}`);
});
