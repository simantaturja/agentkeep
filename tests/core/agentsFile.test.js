import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyEntries } from '../../src/core/agentsFile.js';

test('applyEntries creates heading and bullet in empty file', () => {
  const out = applyEntries('', [{ category: 'Package management', text: 'Use pnpm, never npm' }]);
  assert.match(out, /## Package management/);
  assert.match(out, /- Use pnpm, never npm/);
});

test('applyEntries appends under an existing heading', () => {
  const start = '# Project\n\n## Package management\n\n- Existing rule\n';
  const out = applyEntries(start, [{ category: 'Package management', text: 'Use pnpm, never npm' }]);
  assert.match(out, /- Existing rule/);
  assert.match(out, /- Use pnpm, never npm/);
  // only one occurrence of the heading — not duplicated
  assert.equal(out.match(/## Package management/g).length, 1);
});

test('applyEntries is idempotent for an identical bullet', () => {
  const start = '## Git\n\n- Never force push\n';
  const out = applyEntries(start, [{ category: 'Git', text: 'Never force push' }]);
  assert.equal(out.match(/- Never force push/g).length, 1);
});

test('applyEntries adds a bullet under a new heading even if identical text exists elsewhere', () => {
  const start = '## Git\n\n- Never force push\n\n## Docs\n\n- Update README\n';
  const out = applyEntries(start, [{ category: 'Docs', text: 'Never force push' }]);
  // both sections now contain the bullet — cross-heading text is NOT deduped
  assert.equal(out.match(/- Never force push/g).length, 2);
  assert.match(out, /## Docs[\s\S]*- Never force push/);
});

test('applyEntries handles category names containing regex metacharacters', () => {
  const out = applyEntries('', [{ category: 'C++ (build)', text: 'Use cmake' }]);
  assert.match(out, /## C\+\+ \(build\)/);
  assert.match(out, /- Use cmake/);
  // idempotent second time
  const out2 = applyEntries(out, [{ category: 'C++ (build)', text: 'Use cmake' }]);
  assert.equal(out2.match(/- Use cmake/g).length, 1);
});

test('applyEntries appends new entries after existing ones in the same section (newest last)', () => {
  const start = '## Git\n\n- First rule\n';
  const out = applyEntries(start, [{ category: 'Git', text: 'Second rule' }]);
  assert.ok(out.indexOf('- First rule') < out.indexOf('- Second rule'));
});
