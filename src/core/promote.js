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
