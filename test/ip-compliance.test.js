import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const FORBIDDEN_COMPETITOR_TERMS = [
  '金鏟',
  'TFT',
  '海克斯',
  '小小英雄',
  '英雄聯盟',
  '聯盟戰棋',
  'Riot',
  'Marvel',
  '原神',
  '王者榮耀',
  'URF',
  '暴風大劍',
  '反曲弓',
  '無用大棒',
  '羊刀',
  '藍霸符',
];

function collectPublicSourceFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectPublicSourceFiles(full, out);
    else if (/\.(js|css|html)$/i.test(entry.name)) out.push(full);
  }
  return out;
}

test('IP Compliance Guard: public frontend & worker files contain zero competitor brands or trademarked jargon', () => {
  const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
  const targets = [
    path.join(root, 'index.html'),
    path.join(root, 'styles.css'),
    ...collectPublicSourceFiles(path.join(root, 'src')),
    ...collectPublicSourceFiles(path.join(root, 'workers')),
  ];

  const violations = [];
  for (const file of targets) {
    const content = fs.readFileSync(file, 'utf8');
    for (const term of FORBIDDEN_COMPETITOR_TERMS) {
      if (content.includes(term)) {
        violations.push(`${path.relative(root, file)} contains "${term}"`);
      }
    }
  }

  assert.deepEqual(
    violations,
    [],
    `Found forbidden competitor references in public source:\n${violations.join('\n')}`
  );
});
