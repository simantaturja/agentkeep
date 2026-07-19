import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runNote } from '../../src/commands/note.js';
import { readEvents } from '../../src/core/inbox.js';

test('runNote stages a manual correction', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agentkeep-'));
  writeFileSync(join(dir, 'config.json'), JSON.stringify({}));
  const res = runNote({ agentkeepDir: dir, text: 'deploy only from main' });
  assert.equal(res.staged, true);
  const events = readEvents(join(dir, 'inbox.jsonl'));
  assert.equal(events[0].agent, 'manual');
  assert.equal(events[0].text, 'deploy only from main');
  rmSync(dir, { recursive: true, force: true });
});
