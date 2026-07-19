import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeEvent } from '../../src/core/event.js';
import { appendEvent, readEvents, readPending, setStatus } from '../../src/core/inbox.js';

function tmpInbox() {
  const dir = mkdtempSync(join(tmpdir(), 'agentkeep-'));
  return { path: join(dir, 'inbox.jsonl'), cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

test('readEvents returns [] when file is missing', () => {
  const { path, cleanup } = tmpInbox();
  assert.deepEqual(readEvents(path), []);
  cleanup();
});

test('append then read round-trips events', () => {
  const { path, cleanup } = tmpInbox();
  const a = makeEvent({ agent: 'claude-code', text: 'use pnpm' });
  const b = makeEvent({ agent: 'manual', text: 'never force push' });
  appendEvent(path, a);
  appendEvent(path, b);
  const all = readEvents(path);
  assert.equal(all.length, 2);
  assert.equal(all[0].text, 'use pnpm');
  assert.deepEqual(readPending(path).map(e => e.id), [a.id, b.id]);
  cleanup();
});

test('setStatus updates one event and readPending excludes it', () => {
  const { path, cleanup } = tmpInbox();
  const a = makeEvent({ agent: 'manual', text: 'x' });
  appendEvent(path, a);
  assert.equal(setStatus(path, a.id, 'promoted'), true);
  assert.equal(setStatus(path, 'no-such-id', 'promoted'), false);
  assert.equal(readPending(path).length, 0);
  assert.equal(readEvents(path)[0].status, 'promoted');
  cleanup();
});

test('appendEvent rejects a malformed event', () => {
  const { path, cleanup } = tmpInbox();
  assert.throws(() => appendEvent(path, { text: 'no id or status' }));
  assert.equal(readEvents(path).length, 0);
  cleanup();
});

test('readEvents skips a corrupt line and still returns the valid events', () => {
  const { path, cleanup } = tmpInbox();
  const a = makeEvent({ agent: 'manual', text: 'first' });
  const b = makeEvent({ agent: 'manual', text: 'second' });
  writeFileSync(path, [JSON.stringify(a), '{ this is not valid json', JSON.stringify(b)].join('\n') + '\n');
  const events = readEvents(path);
  assert.equal(events.length, 2);
  assert.deepEqual(events.map(e => e.id), [a.id, b.id]);
  cleanup();
});
