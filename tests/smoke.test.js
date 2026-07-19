import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

test('agentkeep --help exits 0 and lists commands', () => {
  const out = execFileSync('node', ['bin/agentkeep.js', '--help'], { encoding: 'utf8' });
  assert.match(out, /install/);
  assert.match(out, /capture/);
  assert.match(out, /note/);
  assert.match(out, /promote/);
});
