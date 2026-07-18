#!/usr/bin/env bash
# UserPromptSubmit hook: stage correction/preference signals to memory-inbox.
# Dumb regex catch — does NOT write to CLAUDE.md. Human/model promotes later.
set -euo pipefail

INBOX="$CLAUDE_PROJECT_DIR/.claude/memory-inbox.md"
prompt="$(jq -r '.prompt // empty')"
[ -z "$prompt" ] && exit 0

# Correction / durable-preference signals. Case-insensitive.
pattern='(^|[^a-z])(always|never|from now on|stop doing|don.?t ever|don.?t (ever )?use|i told you|like i said|use [a-z0-9_.-]+ not )'
if printf '%s' "$prompt" | grep -qiE "$pattern"; then
  ts="$(date '+%Y-%m-%d %H:%M')"
  # First line only, capped to keep inbox readable.
  line="$(printf '%s' "$prompt" | head -n1 | cut -c1-300)"
  printf -- '- [ ] [%s] %s\n' "$ts" "$line" >> "$INBOX"
fi
exit 0
