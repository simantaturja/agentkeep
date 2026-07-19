import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { claudeCliClient } from '../adapters/claude-cli-client.js';
import { loadConfig } from '../core/config.js';
import { readPending, setStatus } from '../core/inbox.js';
import { proposeDiff } from '../core/llm.js';
import { applyDecisions, filterValidProposals } from '../core/promote.js';

// Interactive review loop. Kept thin; the testable logic lives in core/promote.js.
export async function runPromote({ agmemDir, cwd }) {
  const cfg = loadConfig(agmemDir);
  const inboxPath = join(agmemDir, 'inbox.jsonl');
  const pending = readPending(inboxPath);
  if (pending.length === 0) { stdout.write('agmem: inbox is empty.\n'); return; }

  const targetPath = resolve(cwd, cfg.targetFile);
  const agentsContent = existsSync(targetPath) ? readFileSync(targetPath, 'utf8') : '';

  const client = claudeCliClient();
  const { proposals } = await proposeDiff({ client, model: cfg.model, pendingEvents: pending, agentsContent });
  if (proposals.length === 0) { stdout.write('agmem: no proposals.\n'); return; }

  const pendingIds = pending.map(e => e.id);
  const { valid, dropped } = filterValidProposals(proposals, pendingIds);
  if (dropped.length > 0) {
    process.stderr.write(`agmem: ignored ${dropped.length} proposal(s) with unknown event ids\n`);
  }
  if (valid.length === 0) { stdout.write('agmem: no proposals.\n'); return; }

  const rl = createInterface({ input: stdin, output: stdout });
  const decisions = [];
  for (const p of valid) {
    stdout.write(`\n[${p.action}] ## ${p.category}\n  ${p.text}\n`);
    if (p.contradicts) stdout.write(`  contradicts: ${p.contradicts}\n`);
    const ans = (await rl.question('  approve / edit / reject? [a/e/r] ')).trim().toLowerCase();
    if (ans === 'a') decisions.push({ proposal: p, decision: 'approve' });
    else if (ans === 'e') {
      const edited = await rl.question('  edited text: ');
      decisions.push({ proposal: p, decision: 'approve', editedText: edited.trim() });
    } else decisions.push({ proposal: p, decision: 'reject' });
  }
  rl.close();

  const { content, promotedIds, droppedIds } = applyDecisions(agentsContent, decisions);
  writeFileSync(targetPath, content);
  for (const id of promotedIds) setStatus(inboxPath, id, 'promoted');
  for (const id of droppedIds) setStatus(inboxPath, id, 'dropped');
  stdout.write(`\nagmem: promoted ${promotedIds.length}, dropped ${droppedIds.length} → ${cfg.targetFile}\n`);
}
