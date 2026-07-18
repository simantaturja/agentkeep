# agmem — Shared-Memory Curator (Design)

**Date:** 2026-07-19
**Status:** Design approved, pending spec review
**Working name:** `agmem` (rename before publish)

## Problem

AI coding agents read a persistent instruction file each session — `AGENTS.md`
(agent-agnostic standard, read by Codex, Cursor, Gemini CLI, Copilot, Claude
Code, etc.) or `CLAUDE.md`. That file has two failure modes:

1. **It goes stale.** The repo moves on; the file doesn't. Dead conventions,
   old commands, rules that no longer apply.
2. **It's incomplete from the start.** Corrections a developer gives an agent
   mid-session ("use pnpm not npm", "stop force-pushing") die with the
   conversation. The lesson that would have stopped the agent repeating the
   mistake never lands in the file.

Both reduce to one gap: **the instruction file does not learn.** It only changes
when a human remembers to edit it.

## Why build this (vs adopt existing)

Researched 2026-07-18. Existing tools do NOT fill this niche:

- **Claude Code auto-memory / Gemini CLI auto-memory** — write to a *separate*
  private store, deliberately not the shared committed instruction file.
- **claude-mem** (~88k stars) — session recall via separate store; not the
  committed file.
- **claude-code-auto-memory** — writes to `CLAUDE.md` but Claude-only and
  auto-writes (no human gate).

**Unfilled niche:** capture corrections → stage → *human promotes* into the
**shared, committed, agent-agnostic `AGENTS.md`** — the file teammates read and
every agent honors. That is what makes a *team* faster, not just one dev's
private session. This is the wedge.

## Goals

- Curate the shared, git-tracked, agent-agnostic instruction file.
- Keep a human approval gate on every write to that file (the differentiator).
- Distributable to teams (`npx`).
- Agnostic by architecture; incremental by implementation.

## Non-goals (v1 — YAGNI)

- Proactive stale-entry pruning (deferred to v2; see Staleness below).
- Adapters beyond Claude Code (Gemini/Codex/Cursor → later).
- Web UI, cross-machine sync, analytics.
- Auto-write without a human gate.

## Architecture

Agent-neutral **core** + thin per-agent **adapters**.

```
┌─────────────┐   canonical       ┌───────────────┐         ┌──────────────┐
│  ADAPTER    │  CorrectionEvent  │     CORE      │  diff   │   PROMOTE    │
│ (per-agent) │ ────────────────▶ │  inbox store  │ ──────▶ │  LLM + human │
└─────────────┘                   └───────────────┘         └──────────────┘
 Claude Code                       .agmem/inbox.jsonl         → AGENTS.md
 (UserPromptSubmit hook)           (private, git-ignored)     (git-tracked)
```

### Core (agent-neutral, built once)

Owns everything not specific to an agent:

- `CorrectionEvent` schema (the adapter contract).
- Inbox store: `.agmem/inbox.jsonl`, append-only, git-ignored.
- Promote engine: LLM diff proposal + human review loop.
- AGENTS.md writer.
- Config: `.agmem/config.json` (target file path, capture regex patterns,
  LLM model).

### Adapter (thin, per-agent)

Single responsibility: translate one agent's session data into a
`CorrectionEvent` and hand it to the core. No agent-specific logic in the core.
**v1 ships exactly one adapter (Claude Code).** The adapter contract stays
**provisional** until adapter #2 exists — the interface is refactored from what
genuinely repeats, not guessed up front (rule of three).

### CorrectionEvent schema

One JSON object per inbox line:

```json
{
  "id": "string (stable unique id)",
  "ts": "ISO-8601 timestamp",
  "agent": "claude-code",
  "text": "the captured user message (first line, capped)",
  "source_excerpt": "optional surrounding context",
  "status": "pending | promoted | dropped"
}
```

## Capture (zero LLM)

The inbox **decouples capture cadence from processing cadence** — this is the
key design decision. Capture is cheap, frequent, reliable, and never calls an
LLM. All LLM cost lives in the on-demand promote step.

- **Claude Code adapter** = `UserPromptSubmit` hook. Fires on every prompt,
  before the agent does any work — reliable, no dependence on session-close
  events firing.
- Free **regex/heuristic** match on the prompt (`always`, `never`,
  `from now on`, `stop doing`, `use X not Y`, `I told you`, ...). On match,
  append a `pending` `CorrectionEvent` to the inbox. No match → nothing.
- **Deliberately broad / over-captures.** Noise is fine — the promote step
  filters it. Missing a capture is unrecoverable; capturing noise is cheap.
- **Manual escape hatch:** `agmem note "<text>"` stages a correction by hand
  for anything the regex misses (recovers the recall gap of heuristic capture).

Trade-off accepted: regex has lower recall than a per-turn LLM pass, but a
per-turn LLM pass costs an LLM call every turn and the promote LLM can't recover
what was never captured. Broad regex + manual note is the cheaper, bounded
answer.

## Promote (LLM-assisted, human-gated)

`agmem promote`:

1. Read all `pending` inbox events + current `AGENTS.md`.
2. One **batched** LLM call proposes a **categorized diff**:
   - new entries phrased as instructions, grouped by category,
   - dedup against existing AGENTS.md content,
   - **flag contradictions** with existing rules ("contradicts line 12 —
     replace?").
3. Human **approves / edits / rejects per item**.
4. Approved items written to `AGENTS.md`; corresponding inbox events marked
   `promoted`. Rejected → `dropped`.

Cost is bounded and user-controlled: one LLM call when the user chooses to
review; zero otherwise.

## Staleness (the "goes stale" half)

v1 handles the **common case** via contradiction-flagging at promote time (a new
rule superseding an old one is caught and offered as a replace). **Proactive**
staleness scanning — auditing AGENTS.md against the current repo to flag dead
rules — is a separate feature with its own failure modes and is **deferred to
v2**.

## Stack & distribution

- Node.js CLI.
- `npx agmem install` — writes the Claude Code `UserPromptSubmit` hook into the
  project's Claude Code settings and scaffolds `.agmem/` (inbox + config,
  git-ignores the inbox).
- `agmem promote` — the review command.
- `agmem note "<text>"` — manual capture.
- LLM model configurable in `.agmem/config.json`.

## Interfaces summary

- `agmem install` → wires capture hook + scaffolds `.agmem/`.
- `agmem note "<text>"` → append manual `CorrectionEvent`.
- `agmem promote` → LLM diff → human review → write `AGENTS.md`.
- Adapter contract: produce a `CorrectionEvent`, append via core. (Provisional
  until adapter #2.)

## Testing

- **Core** (agent-neutral, unit-testable in isolation):
  - inbox append/read/status-transition round-trips.
  - promote engine: given inbox + AGENTS.md fixtures, asserts diff structure,
    dedup, contradiction flags (LLM mocked).
  - AGENTS.md writer: idempotent, preserves manual content.
- **Claude Code adapter:**
  - regex capture: matching prompt → event appended; non-matching → nothing
    (pipe-test the hook script with synthesized stdin JSON).
  - `install` writes valid hook config (schema-validate the settings JSON).
- **CLI:** `note` and `promote` command smoke tests.

## Open decisions deferred to implementation plan

- Exact `AGENTS.md` section format for promoted entries.
- Whether `install` targets project vs user Claude Code settings.
- LLM provider/model default.
```
