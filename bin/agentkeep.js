#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [, , cmd, ...rest] = process.argv;

const BIN_PATH = fileURLToPath(import.meta.url);
const AGENTKEEP_DIR = join(process.cwd(), '.agentkeep');

function readStdin() {
  try { return readFileSync(0, 'utf8'); } catch { return ''; }
}

const HELP = `agentkeep — shared-memory curator

Usage:
  agentkeep install            Wire capture hook + scaffold .agentkeep/
  agentkeep capture            (hook) read stdin JSON, stage a correction
  agentkeep note "<text>"      Manually stage a correction
  agentkeep promote            LLM-propose diff to AGENTS.md, review, apply
`;

async function main() {
  switch (cmd) {
    case '--help':
    case undefined:
      process.stdout.write(HELP);
      return;
    case 'install': {
      const { runInstall } = await import('../src/commands/install.js');
      const { created } = runInstall({ cwd: process.cwd(), binPath: BIN_PATH });
      process.stdout.write(`agentkeep: installed. created ${created.length} file(s). Capture hook wired into .claude/settings.json.\n`);
      process.stdout.write('Open /hooks in Claude Code once (or restart) to load the hook.\n');
      return;
    }
    case 'capture': {
      const { runCapture } = await import('../src/commands/capture.js');
      const { staged } = runCapture({ agentkeepDir: AGENTKEEP_DIR, stdinJson: readStdin() });
      if (staged) process.stderr.write('agentkeep: staged 1 correction\n');
      return;
    }
    case 'note': {
      const text = rest.join(' ').trim();
      if (!text) { process.stderr.write('usage: agentkeep note "<text>"\n'); process.exitCode = 1; return; }
      const { runNote } = await import('../src/commands/note.js');
      runNote({ agentkeepDir: AGENTKEEP_DIR, text });
      process.stderr.write('agentkeep: staged 1 note\n');
      return;
    }
    case 'promote': {
      const { runPromote } = await import('../src/commands/promote.js');
      await runPromote({ agentkeepDir: AGENTKEEP_DIR, cwd: process.cwd() });
      return;
    }
    default:
      process.stderr.write(`Unknown command: ${cmd}\n\n${HELP}`);
      process.exitCode = 1;
  }
}

main();
