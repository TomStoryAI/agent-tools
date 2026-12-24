#!/usr/bin/env bash
# Installs the `deepseek` command on macOS, Linux and WSL, checks it, then deletes this skill folder.
set -euo pipefail

main() {
  local here bin key_file had_key answer skill
  here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
  bin="$HOME/.local/bin"
  key_file="$HOME/.claude/deepseek-key"
  mkdir -p "$bin"
  cp "$here/deepseek.sh" "$bin/deepseek"
  chmod 755 "$bin/deepseek"

  if [ "$(command -v deepseek || true)" != "$bin/deepseek" ]; then
    echo "Not finished: add $bin to your PATH, open a new terminal and run this again."
    exit 1
  fi

  had_key=no
  if [ -s "$key_file" ]; then had_key=yes; fi
  echo 'Checking that DeepSeek answers ...'
  if ! answer="$(deepseek -p 'Reply with exactly: OK')" ||
    ! grep -qE '^[^[:alnum:]]*OK[^[:alnum:]]*$' <<<"$answer"; then
    # Ask again next time instead of keeping a key that may be wrong.
    if [ "$had_key" = no ]; then rm -f "$key_file"; fi
    echo "$answer"
    echo 'Not finished: DeepSeek did not answer. The skill stays, so you can run this again.'
    echo "To enter another key, delete $key_file first."
    exit 1
  fi

  # Delete only the installed skill, never a checkout or a linked folder.
  skill="$HOME/.claude/skills/deepseek-setup"
  if [ -d "$skill" ] && [ ! -L "$skill" ] && [ "$here" = "$(cd "$skill" && pwd -P)" ]; then
    cd "$HOME"
    rm -rf "$skill"
    echo 'The setup skill has deleted itself.'
  fi
  echo 'Done. Type "claude" for Claude or "deepseek" for DeepSeek.'
  exit 0
}

# In a function, so bash has read the whole file before the folder is deleted.
main
