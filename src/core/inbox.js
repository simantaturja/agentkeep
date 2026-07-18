import { existsSync, readFileSync, appendFileSync, writeFileSync } from 'node:fs';

export function appendEvent(inboxPath, event) {
  appendFileSync(inboxPath, JSON.stringify(event) + '\n');
}

export function readEvents(inboxPath) {
  if (!existsSync(inboxPath)) return [];
  return readFileSync(inboxPath, 'utf8')
    .split('\n')
    .filter(line => line.trim().length > 0)
    .map(line => JSON.parse(line));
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
