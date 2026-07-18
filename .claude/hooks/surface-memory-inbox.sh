#!/usr/bin/env bash
# SessionStart hook: surface staged memory candidates so they get reviewed.
set -euo pipefail

INBOX="$CLAUDE_PROJECT_DIR/.claude/memory-inbox.md"
# Only unchecked items ("- [ ]") count as pending.
if [ -s "$INBOX" ] && grep -q '^- \[ \]' "$INBOX"; then
  pending="$(grep '^- \[ \]' "$INBOX")"
  ctx="Pending memory candidates staged in .claude/memory-inbox.md (captured from prior corrections). Review each: promote durable conventions into ./CLAUDE.md, then mark the line done by changing '- [ ]' to '- [x]'. Drop noise by deleting the line.

$pending"
  jq -n --arg c "$ctx" '{hookSpecificOutput:{hookEventName:"SessionStart",additionalContext:$c}}'
fi
exit 0
