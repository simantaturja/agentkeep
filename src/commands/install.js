import { mkdirSync, existsSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { DEFAULT_PATTERNS } from '../core/config.js';
import { mergeHook } from '../adapters/claude-code.js';

export function runInstall({ cwd, binPath }) {
  const claudeDir = join(cwd, '.claude');
  const settingsPath = join(claudeDir, 'settings.json');
  let settings = {};
  if (existsSync(settingsPath)) {
    try {
      settings = JSON.parse(readFileSync(settingsPath, 'utf8'));
    } catch {
      throw new Error('.claude/settings.json is not valid JSON — fix it and re-run agentkeep install');
    }
  }

  const created = [];
  const agentkeepDir = join(cwd, '.agentkeep');
  mkdirSync(agentkeepDir, { recursive: true });

  const configPath = join(agentkeepDir, 'config.json');
  if (!existsSync(configPath)) {
    writeFileSync(configPath, JSON.stringify(
      { targetFile: 'AGENTS.md', patterns: DEFAULT_PATTERNS, model: 'sonnet' }, null, 2) + '\n');
    created.push(configPath);
  }

  const inboxPath = join(agentkeepDir, 'inbox.jsonl');
  if (!existsSync(inboxPath)) { writeFileSync(inboxPath, ''); created.push(inboxPath); }

  // git-ignore the private inbox.
  const giPath = join(cwd, '.gitignore');
  const giLine = '.agentkeep/inbox.jsonl';
  const gi = existsSync(giPath) ? readFileSync(giPath, 'utf8') : '';
  if (!gi.split('\n').some(l => l.trim() === giLine)) {
    appendFileSync(giPath, (gi.endsWith('\n') || gi === '' ? '' : '\n') + giLine + '\n');
  }

  // Merge the capture hook into Claude Code settings.
  mkdirSync(claudeDir, { recursive: true });
  const hookCommand = `node ${binPath} capture`;
  writeFileSync(settingsPath, JSON.stringify(mergeHook(settings, hookCommand), null, 2) + '\n');

  return { created };
}
