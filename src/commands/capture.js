import { join } from 'node:path';
import { loadConfig } from '../core/config.js';
import { isCorrection, firstLine } from '../core/capture.js';
import { makeEvent } from '../core/event.js';
import { appendEvent } from '../core/inbox.js';

export function runCapture({ agentkeepDir, stdinJson }) {
  let prompt = '';
  try { prompt = JSON.parse(stdinJson || '{}').prompt || ''; } catch { prompt = ''; }
  if (!prompt) return { staged: false };
  const cfg = loadConfig(agentkeepDir);
  if (!isCorrection(prompt, cfg.patterns)) return { staged: false };
  const event = makeEvent({ agent: 'claude-code', text: firstLine(prompt) });
  appendEvent(join(agentkeepDir, 'inbox.jsonl'), event);
  return { staged: true };
}
