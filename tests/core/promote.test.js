import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyDecisions, filterValidProposals } from '../../src/core/promote.js';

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

test('filterValidProposals keeps all when all eventIds are pending', () => {
  const proposals = [{ eventId: 'e1' }, { eventId: 'e2' }];
  const { valid, dropped } = filterValidProposals(proposals, ['e1', 'e2']);
  assert.deepEqual(valid, proposals);
  assert.deepEqual(dropped, []);
});

test('filterValidProposals drops proposals with hallucinated eventIds', () => {
  const proposals = [{ eventId: 'e1' }, { eventId: 'hallucinated' }];
  const { valid, dropped } = filterValidProposals(proposals, ['e1', 'e2']);
  assert.deepEqual(valid, [{ eventId: 'e1' }]);
  assert.deepEqual(dropped, [{ eventId: 'hallucinated' }]);
});

test('filterValidProposals handles empty proposals', () => {
  const { valid, dropped } = filterValidProposals([], ['e1']);
  assert.deepEqual(valid, []);
  assert.deepEqual(dropped, []);
});
