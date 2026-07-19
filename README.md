# agentkeep

Curate the shared, committed `AGENTS.md` your AI coding agents actually read.

`agentkeep` captures the corrections you give an agent mid-session ("use pnpm not npm",
"never force-push") into a private inbox, then — with a human approval gate — promotes
them into `AGENTS.md`. Unlike built-in auto-memory (which writes to a separate private
store), `agentkeep` targets the shared, git-tracked, agent-agnostic file every agent honors
and your teammates read.

**How it works**

```
you correct the agent
  → UserPromptSubmit hook → regex match → staged in .agentkeep/inbox.jsonl   [free, no LLM]
  ... corrections accumulate ...

whenever you want:
  agentkeep promote
  → LLM proposes a categorized diff to AGENTS.md (dedup + contradiction flags)
  → you approve / edit / reject each item
  → written to AGENTS.md                                                  [one batched LLM call]
```

Capture is cheap, frequent, and never calls an LLM. All LLM cost lives in the on-demand
`promote` step. Nothing is written to `AGENTS.md` without your per-item approval.

## Requirements

- Node.js ≥ 18
- Claude Code, logged in (`/login`). Capture uses its `UserPromptSubmit` hook;
  `promote` runs on your existing Claude subscription via the `claude` CLI — **no
  `ANTHROPIC_API_KEY` needed**.
- Zero runtime npm dependencies.

## Installation

> Not published to npm yet. Install from source.

**1. Clone and link the CLI globally**

```bash
git clone <this-repo-url> agentkeep
cd agentkeep
npm install
npm link          # puts `agentkeep` on your PATH
```

`npm link` symlinks the `agentkeep` binary so you can run it from any project. To remove it
later: `npm unlink -g agentkeep`.

**2. Install it into a project you want curated**

From the root of the repo whose `AGENTS.md` you want to grow:

```bash
cd /path/to/your/project
agentkeep install
```

This:
- creates `.agentkeep/config.json` and an empty `.agentkeep/inbox.jsonl`
- git-ignores `.agentkeep/inbox.jsonl` (private staging, never committed)
- wires a Claude Code `UserPromptSubmit` hook into `.claude/settings.json`

**3. Activate the hook in Claude Code**

Claude Code loads hooks at startup. After `agentkeep install`, open `/hooks` once (or restart
Claude Code) so the capture hook takes effect.

> Once published, steps 1–2 collapse to `npx agentkeep install`.

## Usage

```bash
agentkeep install            # wire the capture hook + scaffold .agentkeep/ (run once per project)
agentkeep note "<text>"      # manually stage a correction the regex might miss
agentkeep promote            # LLM-propose a diff to AGENTS.md, review, apply
```

`capture` runs automatically via the hook — you don't invoke it by hand.

### Promoting

```bash
agentkeep promote
```

`promote` shells out to the `claude` CLI in headless mode, so it uses your existing
Claude Code login (Pro/Max/Team/Enterprise subscription) — no API key, no metered
billing. Just make sure you're logged in (`/login` in Claude Code).

> **Note:** in headless mode the `claude` CLI silently prefers `ANTHROPIC_API_KEY` over
> your subscription when that variable is set. `agentkeep` strips it from the subprocess
> environment so `promote` always runs on your subscription.

For each proposed entry you'll be prompted `approve / edit / reject? [a/e/r]`. Approved
entries are written under `## <category>` headings in `AGENTS.md`; the corresponding inbox
items are marked done.

## Configuration

`.agentkeep/config.json` (created by `install`):

```json
{
  "targetFile": "AGENTS.md",
  "patterns": ["always", "never", "from now on", "use X not Y", "..."],
  "model": "sonnet"
}
```

- `targetFile` — the file to curate (set to `CLAUDE.md` if you prefer)
- `patterns` — regex source strings; a prompt matching any (case-insensitive) is staged.
  Broad by design — noise is filtered at `promote` time.
- `model` — passed to `claude --model` for `promote` (alias like `sonnet`/`opus`/`haiku`,
  or a full model id)

## What's in v1

Claude Code adapter, regex capture → inbox, LLM-assisted human-gated promote.

**Not yet (v2):** Gemini/Codex/Cursor adapters · proactive stale-entry pruning · web UI ·
cross-machine sync.

## Development

```bash
npm test          # node --test, no test-framework dependency
```

Architecture: an agent-neutral core (`src/core/`: event, inbox, config, capture, LLM
proposal, AGENTS.md writer) plus a thin per-agent adapter (`src/adapters/`) and command
layer (`src/commands/`). The capture path is deliberately SDK-free so it stays fast on
every prompt.
