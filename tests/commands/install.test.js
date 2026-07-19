import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInstall } from '../../src/commands/install.js';

test('runInstall scaffolds .agentkeep and wires the hook', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'agentkeep-proj-'));
  runInstall({ cwd, binPath: '/x/bin/agentkeep.js' });

  assert.ok(existsSync(join(cwd, '.agentkeep', 'config.json')));
  assert.ok(existsSync(join(cwd, '.agentkeep', 'inbox.jsonl')));

  const settings = JSON.parse(readFileSync(join(cwd, '.claude', 'settings.json'), 'utf8'));
  const cmds = settings.hooks.UserPromptSubmit.flatMap(g => g.hooks.map(h => h.command));
  assert.ok(cmds.some(c => c.includes('/x/bin/agentkeep.js') && c.includes('capture')));

  const gitignore = readFileSync(join(cwd, '.gitignore'), 'utf8');
  assert.match(gitignore, /\.agentkeep\/inbox\.jsonl/);

  rmSync(cwd, { recursive: true, force: true });
});

test('runInstall throws on malformed existing settings.json without creating .agentkeep (fail before side effects)', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'agentkeep-proj-'));
  mkdirSync(join(cwd, '.claude'), { recursive: true });
  writeFileSync(join(cwd, '.claude', 'settings.json'), '{ this is not valid json');

  assert.throws(
    () => runInstall({ cwd, binPath: '/x/bin/agentkeep.js' }),
    /not valid JSON/,
  );
  assert.equal(existsSync(join(cwd, '.agentkeep')), false);

  rmSync(cwd, { recursive: true, force: true });
});
