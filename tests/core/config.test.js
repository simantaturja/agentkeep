import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig, DEFAULT_PATTERNS } from '../../src/core/config.js';

test('loadConfig returns defaults when no file present', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agentkeep-'));
  const cfg = loadConfig(dir);
  assert.equal(cfg.targetFile, 'AGENTS.md');
  assert.deepEqual(cfg.patterns, DEFAULT_PATTERNS);
  assert.ok(cfg.model.length > 0);
  rmSync(dir, { recursive: true, force: true });
});

test('loadConfig merges user overrides over defaults', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agentkeep-'));
  writeFileSync(join(dir, 'config.json'), JSON.stringify({ targetFile: 'CLAUDE.md' }));
  const cfg = loadConfig(dir);
  assert.equal(cfg.targetFile, 'CLAUDE.md');
  assert.deepEqual(cfg.patterns, DEFAULT_PATTERNS); // untouched keys keep defaults
  rmSync(dir, { recursive: true, force: true });
});

test('loadConfig falls back to defaults when config.json is malformed', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agentkeep-'));
  writeFileSync(join(dir, 'config.json'), '{ not valid json');
  const cfg = loadConfig(dir);
  assert.equal(cfg.targetFile, 'AGENTS.md');
  assert.deepEqual(cfg.patterns, DEFAULT_PATTERNS);
  rmSync(dir, { recursive: true, force: true });
});
