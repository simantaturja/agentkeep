import { existsSync, readFileSync, appendFileSync, writeFileSync } from 'node:fs';
import { isValidEvent } from './event.js';

export function appendEvent(inboxPath, event) {
  if (!isValidEvent(event)) {
    throw new Error('appendEvent: invalid event');
  }
  appendFileSync(inboxPath, JSON.stringify(event) + '\n');
}

export function readEvents(inboxPath) {
  if (!existsSync(inboxPath)) return [];
  const events = [];
  for (const line of readFileSync(inboxPath, 'utf8').split('\n')) {
    if (line.trim().length === 0) continue;
    try {
      events.push(JSON.parse(line));
    } catch {
      console.warn('agentkeep: skipping corrupt inbox line');
    }
  }
  return events;
}

export function readPending(inboxPath) {
  return readEvents(inboxPath).filter(e => e.status === 'pending');
}

export function setStatus(inboxPath, id, status) {
  const events = readEvents(inboxPath);
  let matched = false;
  for (const e of events) {
    if (e.id === id) { e.status = status; matched = true; }
  }
  if (matched) {
    writeFileSync(inboxPath, events.map(e => JSON.stringify(e)).join('\n') + '\n');
  }
  return matched;
}
