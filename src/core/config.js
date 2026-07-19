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
  model: 'claude-sonnet-5',
};

export function loadConfig(agmemDir) {
  const path = join(agmemDir, 'config.json');
  let user = {};
  if (existsSync(path)) {
    try {
      user = JSON.parse(readFileSync(path, 'utf8'));
    } catch {
      process.stderr.write('agmem: .agmem/config.json is not valid JSON, using defaults\n');
      user = {};
    }
  }
  return { ...DEFAULTS, ...user };
}
