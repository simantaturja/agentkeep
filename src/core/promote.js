import { applyEntries } from './agentsFile.js';

export function applyDecisions(agentsContent, decisions) {
  const approved = decisions.filter(d => d.decision === 'approve');
  const entries = approved.map(d => ({
    category: d.proposal.category,
    text: d.editedText ?? d.proposal.text,
  }));
  const content = applyEntries(agentsContent, entries);
  return {
    content,
    promotedIds: approved.map(d => d.proposal.eventId),
    droppedIds: decisions.filter(d => d.decision === 'reject').map(d => d.proposal.eventId),
  };
}

export function filterValidProposals(proposals, pendingIds) {
  const valid = [], dropped = [];
  const idset = new Set(pendingIds);
  for (const p of proposals) (idset.has(p.eventId) ? valid : dropped).push(p);
  return { valid, dropped };
}
