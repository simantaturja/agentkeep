import { join } from 'node:path';
import { makeEvent } from '../core/event.js';
import { appendEvent } from '../core/inbox.js';

export function runNote({ agentkeepDir, text }) {
  const event = makeEvent({ agent: 'manual', text: text.trim() });
  appendEvent(join(agentkeepDir, 'inbox.jsonl'), event);
  return { staged: true };
}
