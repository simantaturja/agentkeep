#!/usr/bin/env node
const [, , cmd, ...rest] = process.argv;

const HELP = `agmem — shared-memory curator

Usage:
  agmem install            Wire capture hook + scaffold .agmem/
  agmem capture            (hook) read stdin JSON, stage a correction
  agmem note "<text>"      Manually stage a correction
  agmem promote            LLM-propose diff to AGENTS.md, review, apply
`;

async function main() {
  switch (cmd) {
    case '--help':
    case undefined:
      process.stdout.write(HELP);
      return;
    default:
      process.stderr.write(`Unknown command: ${cmd}\n\n${HELP}`);
      process.exitCode = 1;
  }
}

main();
