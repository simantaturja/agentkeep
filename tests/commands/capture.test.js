import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runCapture } from '../../src/commands/capture.js';
import { readEvents } from '../../src/core/inbox.js';

function agentkeepDir() {
  const dir = mkdtempSync(join(tmpdir(), 'agentkeep-'));
  writeFileSync(join(dir, 'config.json'), JSON.stringify({}));
  return dir;
}

test('runCapture stages a matching prompt', () => {
  const dir = agentkeepDir();
  const res = runCapture({ agentkeepDir: dir, stdinJson: JSON.stringify({ prompt: 'always use pnpm not npm' }) });
  assert.equal(res.staged, true);
  const events = readEvents(join(dir, 'inbox.jsonl'));
  assert.equal(events.length, 1);
  assert.equal(events[0].text, 'always use pnpm not npm');
  assert.equal(events[0].agent, 'claude-code');
  rmSync(dir, { recursive: true, force: true });
});

test('runCapture ignores a non-matching prompt', () => {
  const dir = agentkeepDir();
  const res = runCapture({ agentkeepDir: dir, stdinJson: JSON.stringify({ prompt: 'what does this do?' }) });
  assert.equal(res.staged, false);
  assert.equal(readEvents(join(dir, 'inbox.jsonl')).length, 0);
  rmSync(dir, { recursive: true, force: true });
});
