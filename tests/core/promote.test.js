import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyDecisions } from '../../src/core/promote.js';

test('applyDecisions writes approved entries and records ids', () => {
  const decisions = [
    { proposal: { eventId: 'e1', action: 'add', category: 'Git', text: 'Never force push' }, decision: 'approve' },
    { proposal: { eventId: 'e2', action: 'add', category: 'Git', text: 'noise' }, decision: 'reject' },
    { proposal: { eventId: 'e3', action: 'add', category: 'Build', text: 'raw' }, decision: 'approve', editedText: 'Run npm run build before pushing' },
  ];
  const { content, promotedIds, droppedIds } = applyDecisions('', decisions);
  assert.match(content, /- Never force push/);
  assert.match(content, /- Run npm run build before pushing/);
  assert.doesNotMatch(content, /noise/);
  assert.deepEqual(promotedIds, ['e1', 'e3']);
  assert.deepEqual(droppedIds, ['e2']);
});
