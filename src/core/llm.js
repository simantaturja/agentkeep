const SYSTEM = `You curate a shared AGENTS.md instruction file for AI coding agents.
Given a list of staged correction events and the current AGENTS.md content, propose
concise, imperative instruction entries. Deduplicate against existing content. If an
entry contradicts an existing line, set "action":"replace" and put the conflicting
existing text in "contradicts". Otherwise "action":"add".
Respond with ONLY JSON: {"proposals":[{"eventId","action","category","text","contradicts"?}]}.`;

function extractJson(text) {
  let candidate = text.trim();
  const fenced = candidate.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    candidate = fenced[1].trim();
  } else {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
      candidate = candidate.slice(start, end + 1);
    }
  }
  try {
    return JSON.parse(candidate);
  } catch {
    throw new Error('proposeDiff: model returned unparseable output');
  }
}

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
  const parsed = extractJson(text);
  return { proposals: Array.isArray(parsed.proposals) ? parsed.proposals : [] };
}
