const SYSTEM = `You curate a shared AGENTS.md instruction file for AI coding agents.
Given a list of staged correction events and the current AGENTS.md content, propose
concise, imperative instruction entries. Deduplicate against existing content. If an
entry contradicts an existing line, set "action":"replace" and put the conflicting
existing text in "contradicts". Otherwise "action":"add".
Respond with ONLY JSON: {"proposals":[{"eventId","action","category","text","contradicts"?}]}.`;

export async function proposeDiff({ client, model, pendingEvents, agentsContent }) {
  if (!pendingEvents || pendingEvents.length === 0) return { proposals: [] };

  const user = JSON.stringify({
    current_agents_md: agentsContent,
    staged_events: pendingEvents.map(e => ({ eventId: e.id, text: e.text })),
  });

  const res = await client.messages.create({
    model,
    max_tokens: 2048,
    messages: [
      { role: 'user', content: `${SYSTEM}\n\nINPUT:\n${user}` },
    ],
  });

  const text = res.content.map(c => c.text || '').join('');
  const parsed = JSON.parse(text);
  return { proposals: Array.isArray(parsed.proposals) ? parsed.proposals : [] };
}
