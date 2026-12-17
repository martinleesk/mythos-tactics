import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function walkJs(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkJs(full));
    else if (entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}

function collectExports(filePath, seen = new Set()) {
  const resolved = path.resolve(filePath);
  if (seen.has(resolved) || !fs.existsSync(resolved)) return new Set();
  seen.add(resolved);
  const txt = fs.readFileSync(resolved, 'utf8');
  const names = new Set();

  for (const m of txt.matchAll(/export\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z0-9_$]+)/g)) {
    names.add(m[1]);
  }
  for (const m of txt.matchAll(/export\s*\{([^}]+)\}/g)) {
    for (const part of m[1].split(',')) {
      const cleaned = part.trim();
      if (!cleaned) continue;
      const alias = cleaned.includes(' as ') ? cleaned.split(/\s+as\s+/)[1].trim() : cleaned;
      names.add(alias);
    }
  }
  for (const m of txt.matchAll(/export\s+\*\s+from\s+['"](\.[^'"]+)['"]/g)) {
    const sub = path.resolve(path.dirname(resolved), m[1]);
    for (const n of collectExports(sub, seen)) names.add(n);
  }
  return names;
}

test('all relative ES module named imports across src/ resolve to real exports', () => {
  const srcRoot = path.resolve('src');
  const files = walkJs(srcRoot);
  const broken = [];

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const regex = /import\s+\{([^}]+)\}\s+from\s+['"](\.[^'"]+)['"]/g;
    for (const m of content.matchAll(regex)) {
      const names = m[1]
        .split(',')
        .map((s) => s.trim().split(/\s+as\s+/)[0].trim())
        .filter(Boolean);
      const targetPath = path.resolve(path.dirname(file), m[2]);
      if (!fs.existsSync(targetPath)) {
        broken.push(`${path.relative(srcRoot, file)} -> missing file ${m[2]}`);
        continue;
      }
      const exportsSet = collectExports(targetPath);
      for (const name of names) {
        if (!exportsSet.has(name)) {
          broken.push(`${path.relative(srcRoot, file)} imports missing '${name}' from ${m[2]}`);
        }
      }
    }
  }

  assert.deepEqual(broken, [], `Broken ESM named imports:\n${broken.join('\n')}`);
});
