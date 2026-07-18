import { randomUUID } from 'node:crypto';

const STATUSES = new Set(['pending', 'promoted', 'dropped']);

export function makeEvent({ agent, text, source_excerpt = '' }) {
  return {
    id: randomUUID(),
    ts: new Date().toISOString(),
    agent,
    text,
    source_excerpt,
    status: 'pending',
  };
}

export function isValidEvent(o) {
  return !!o
    && typeof o.id === 'string' && o.id.length > 0
    && typeof o.ts === 'string' && !Number.isNaN(Date.parse(o.ts))
    && typeof o.agent === 'string' && o.agent.length > 0
    && typeof o.text === 'string'
    && STATUSES.has(o.status);
}
