---
name: deepseek-setup
description: Use when the user wants a `deepseek` terminal command that starts Claude Code with DeepSeek, next to the normal `claude` command. One-time setup.
disable-model-invocation: true
---

# DeepSeek setup

Installs a `deepseek` command, checks that DeepSeek answers, then deletes this skill folder.
The installer needs a terminal of its own because the user types the API key there. Never ask for
the key in chat.

**Windows:** open the installer in a new window:

```powershell
Start-Process powershell.exe -ArgumentList '-NoExit', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$env:USERPROFILE\.claude\skills\deepseek-setup\install.ps1`""
```

**macOS, Linux, WSL:** ask the user to run this in their own terminal:

```bash
bash ~/.claude/skills/deepseek-setup/install.sh
```

Then tell the user:

- `claude` starts Claude and `deepseek` starts DeepSeek, with the same options.
- To take a conversation along, `/exit` and run `deepseek --continue --fork-session`, or
  `claude --continue --fork-session --model opus` for the way back. This sends the whole
  conversation to the other provider.
- If the check fails, the skill stays and the installer can be run again.
