#!/usr/bin/env bash
# Starts Claude Code with DeepSeek. Installed as ~/.local/bin/deepseek.
set -euo pipefail
key_file="$HOME/.claude/deepseek-key"
if [ ! -s "$key_file" ]; then
  read -rsp 'DeepSeek API key (stored in a file only you can read): ' key; echo >&2
  [ -n "$key" ] || { echo 'No key entered.' >&2; exit 1; }
  mkdir -p "$HOME/.claude"
  (umask 077; printf '%s\n' "$key" > "$key_file")
fi
# Leftovers of a surrounding Claude Code session, and the Anthropic key, which DeepSeek must not get.
for name in $(compgen -e); do
  case "$name" in
    ANTHROPIC_*|CLAUDECODE|CLAUDE_PID|CLAUDE_CODE_SESSION*|CLAUDE_CODE_CHILD*|CLAUDE_CODE_MESSAGING*|CLAUDE_CODE_ENTRYPOINT|CLAUDE_CODE_STARTER*)
      unset "$name" ;;
  esac
done
model='deepseek-flash[1m]'
ANTHROPIC_AUTH_TOKEN="$(cat "$key_file")"
export ANTHROPIC_AUTH_TOKEN
export ANTHROPIC_BASE_URL=https://api.deepseek.com/anthropic
export ANTHROPIC_MODEL="$model" ANTHROPIC_DEFAULT_OPUS_MODEL="$model" ANTHROPIC_DEFAULT_SONNET_MODEL="$model"
export ANTHROPIC_DEFAULT_HAIKU_MODEL=deepseek-flash CLAUDE_CODE_SUBAGENT_MODEL=deepseek-flash
export CLAUDE_CODE_EFFORT_LEVEL=max CLAUDE_CODE_AUTO_COMPACT_WINDOW=786432
exec claude --model "$model" "$@"
