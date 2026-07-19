import { test } from 'node:test';
import assert from 'node:assert/strict';
import { proposeDiff } from '../../src/core/llm.js';

function fakeClient(jsonText) {
  return {
    messages: {
      create: async () => ({ content: [{ type: 'text', text: jsonText }] }),
    },
  };
}

test('proposeDiff parses proposals from the model response', async () => {
  const client = fakeClient(JSON.stringify({
    proposals: [
      { eventId: 'e1', action: 'add', category: 'Package management', text: 'Use pnpm, never npm' },
    ],
  }));
  const { proposals } = await proposeDiff({
    client, model: 'claude-sonnet-5',
    pendingEvents: [{ id: 'e1', text: 'use pnpm not npm' }],
    agentsContent: '',
  });
  assert.equal(proposals.length, 1);
  assert.equal(proposals[0].eventId, 'e1');
  assert.equal(proposals[0].action, 'add');
});

test('proposeDiff returns empty proposals when there are no pending events', async () => {
  let called = false;
  const client = { messages: { create: async () => { called = true; return { content: [{ type: 'text', text: '{}' }] }; } } };
  const { proposals } = await proposeDiff({ client, model: 'm', pendingEvents: [], agentsContent: '' });
  assert.deepEqual(proposals, []);
  assert.equal(called, false); // no LLM call when nothing pending
});

test('proposeDiff parses a fenced ```json response', async () => {
  const body = JSON.stringify({ proposals: [{ eventId: 'e1', action: 'add', category: 'Git', text: 'Never force push' }] });
  const client = fakeClient('```json\n' + body + '\n```');
  const { proposals } = await proposeDiff({
    client, model: 'claude-sonnet-5',
    pendingEvents: [{ id: 'e1', text: 'never force push' }],
    agentsContent: '',
  });
  assert.equal(proposals.length, 1);
  assert.equal(proposals[0].eventId, 'e1');
});

test('proposeDiff parses a prose-wrapped fenced response', async () => {
  const body = JSON.stringify({ proposals: [{ eventId: 'e1', action: 'add', category: 'Git', text: 'Never force push' }] });
  const client = fakeClient('Sure, here is the diff:\n```json\n' + body + '\n```\nLet me know if you need anything else.');
  const { proposals } = await proposeDiff({
    client, model: 'claude-sonnet-5',
    pendingEvents: [{ id: 'e1', text: 'never force push' }],
    agentsContent: '',
  });
  assert.equal(proposals.length, 1);
  assert.equal(proposals[0].eventId, 'e1');
});

test('proposeDiff throws a clear error on unparseable garbage', async () => {
  const client = fakeClient('not json at all, sorry I cannot help with that');
  await assert.rejects(
    () => proposeDiff({ client, model: 'm', pendingEvents: [{ id: 'e1', text: 'x' }], agentsContent: '' }),
    /unparseable/,
  );
});
