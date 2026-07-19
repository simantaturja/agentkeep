import { spawnSync } from 'node:child_process';

// An LLM client backed by the local `claude` CLI in headless mode, so `promote`
// runs on the user's existing Claude Code subscription instead of a metered
// ANTHROPIC_API_KEY. Exposes the same `.messages.create()` shape proposeDiff
// expects, so it drops in where the Anthropic SDK client used to be.
//
// Auth: `claude -p` uses subscription OAuth by default. We strip ANTHROPIC_API_KEY
// from the child env because, in headless mode, its mere presence silently
// switches billing to the metered API. We do NOT pass --bare (bare mode skips
// OAuth and would force an API key).
export function claudeCliClient() {
  return {
    messages: {
      create({ model, messages }) {
        const prompt = messages.map(m => m.content).join('\n');
        const env = { ...process.env };
        delete env.ANTHROPIC_API_KEY;

        const res = spawnSync(
          'claude',
          ['-p', '--model', model, '--output-format', 'json'],
          { input: prompt, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
        );

        if (res.error) {
          if (res.error.code === 'ENOENT') {
            throw new Error('agentkeep promote: `claude` CLI not found on PATH — install Claude Code and run /login');
          }
          throw res.error;
        }
        if (res.status !== 0) {
          const reason = (res.stderr || res.stdout || '').trim();
          throw new Error(`agentkeep promote: claude CLI failed (exit ${res.status}): ${reason}`);
        }

        let parsed;
        try {
          parsed = JSON.parse(res.stdout);
        } catch {
          throw new Error('agentkeep promote: could not parse claude CLI output');
        }
        return { content: [{ type: 'text', text: parsed.result ?? '' }] };
      },
    },
  };
}
