import { mkdirSync, existsSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { DEFAULT_PATTERNS } from '../core/config.js';
import { mergeHook } from '../adapters/claude-code.js';

export function runInstall({ cwd, binPath }) {
  const created = [];
  const agmemDir = join(cwd, '.agmem');
  mkdirSync(agmemDir, { recursive: true });

  const configPath = join(agmemDir, 'config.json');
  if (!existsSync(configPath)) {
    writeFileSync(configPath, JSON.stringify(
      { targetFile: 'AGENTS.md', patterns: DEFAULT_PATTERNS, model: 'claude-sonnet-5' }, null, 2) + '\n');
    created.push(configPath);
  }

  const inboxPath = join(agmemDir, 'inbox.jsonl');
  if (!existsSync(inboxPath)) { writeFileSync(inboxPath, ''); created.push(inboxPath); }

  // git-ignore the private inbox.
  const giPath = join(cwd, '.gitignore');
  const giLine = '.agmem/inbox.jsonl';
  const gi = existsSync(giPath) ? readFileSync(giPath, 'utf8') : '';
  if (!gi.split('\n').some(l => l.trim() === giLine)) {
    appendFileSync(giPath, (gi.endsWith('\n') || gi === '' ? '' : '\n') + giLine + '\n');
  }

  // Merge the capture hook into Claude Code settings.
  const claudeDir = join(cwd, '.claude');
  mkdirSync(claudeDir, { recursive: true });
  const settingsPath = join(claudeDir, 'settings.json');
  const settings = existsSync(settingsPath) ? JSON.parse(readFileSync(settingsPath, 'utf8')) : {};
  const hookCommand = `node ${binPath} capture`;
  writeFileSync(settingsPath, JSON.stringify(mergeHook(settings, hookCommand), null, 2) + '\n');

  return { created };
}
