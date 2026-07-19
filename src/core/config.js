import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const DEFAULT_PATTERNS = [
  '(^|[^a-z])always([^a-z]|$)',
  '(^|[^a-z])never([^a-z]|$)',
  'from now on',
  'stop doing',
  "don.?t ever",
  "don.?t (ever )?use",
  'i told you',
  'like i said',
  'use [a-z0-9_.-]+ not ',
];

const DEFAULTS = {
  targetFile: 'AGENTS.md',
  patterns: DEFAULT_PATTERNS,
  model: 'sonnet',
};

export function loadConfig(agentkeepDir) {
  const path = join(agentkeepDir, 'config.json');
  let user = {};
  if (existsSync(path)) {
    try {
      user = JSON.parse(readFileSync(path, 'utf8'));
    } catch {
      process.stderr.write('agentkeep: .agentkeep/config.json is not valid JSON, using defaults\n');
      user = {};
    }
  }
  return { ...DEFAULTS, ...user };
}
