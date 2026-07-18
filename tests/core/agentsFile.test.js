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
