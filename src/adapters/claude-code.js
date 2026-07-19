// Claude Code adapter: knows how to express the capture hook in settings.json.

export function mergeHook(settings, hookCommand) {
  const next = structuredClone(settings ?? {});
  next.hooks ??= {};
  next.hooks.UserPromptSubmit ??= [];

  const existing = next.hooks.UserPromptSubmit.flatMap(g => (g.hooks ?? []).map(h => h.command));
  if (existing.includes(hookCommand)) return next;

  next.hooks.UserPromptSubmit.push({
    hooks: [{ type: 'command', command: hookCommand, timeout: 5 }],
  });
  return next;
}
