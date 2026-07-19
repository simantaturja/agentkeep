import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeHook } from '../../src/adapters/claude-code.js';

test('mergeHook adds a UserPromptSubmit command hook', () => {
  const out = mergeHook({}, 'node /x/bin/agentkeep.js capture');
  const cmds = out.hooks.UserPromptSubmit[0].hooks.map(h => h.command);
  assert.ok(cmds.includes('node /x/bin/agentkeep.js capture'));
});

test('mergeHook preserves existing hooks and does not duplicate', () => {
  const existing = { hooks: { UserPromptSubmit: [{ hooks: [{ type: 'command', command: 'node /x/bin/agentkeep.js capture' }] }] } };
  const out = mergeHook(existing, 'node /x/bin/agentkeep.js capture');
  const all = out.hooks.UserPromptSubmit.flatMap(g => g.hooks.map(h => h.command));
  assert.equal(all.filter(c => c === 'node /x/bin/agentkeep.js capture').length, 1);
});
