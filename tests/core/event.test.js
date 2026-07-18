import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeEvent, isValidEvent } from '../../src/core/event.js';

test('makeEvent produces a valid pending event', () => {
  const e = makeEvent({ agent: 'claude-code', text: 'use pnpm not npm' });
  assert.equal(e.status, 'pending');
  assert.equal(e.agent, 'claude-code');
  assert.equal(e.text, 'use pnpm not npm');
  assert.equal(e.source_excerpt, '');
  assert.equal(typeof e.id, 'string');
  assert.ok(e.id.length > 0);
  assert.ok(!Number.isNaN(Date.parse(e.ts)));
  assert.ok(isValidEvent(e));
});

test('isValidEvent rejects malformed objects', () => {
  assert.equal(isValidEvent({}), false);
  assert.equal(isValidEvent({ id: 'x', ts: 't', agent: 'a', text: 't', status: 'bogus' }), false);
});
