---
name: switch-provider
description: Use when the user wants to switch Claude Code between Claude (Anthropic) and DeepSeek, or change the stored DeepSeek API key.
argument-hint: "deepseek | claude [fresh] [pro] [reset-key]"
disable-model-invocation: true
---

# Switch provider

A running session cannot change its provider: the environment is read at start. `switch.ps1`
opens a new window with the right variables and a copy of this conversation.

Arguments: `$ARGUMENTS`

## Steps

1. Take the provider (`deepseek` or `claude`) from the arguments. If it is missing, ask.
2. Run this with the PowerShell tool, with the provider filled in:

   ```powershell
   & "$env:USERPROFILE\.claude\skills\switch-provider\switch.ps1" deepseek -NewWindow -SessionId $env:CLAUDE_CODE_SESSION_ID
   ```

   | Argument | Change to the command |
   |---|---|
   | `fresh` | leave out `-SessionId ...` (starts without this conversation) |
   | `pro` | add `-Model deepseek-v4-pro` (DeepSeek only; cannot see images) |
   | `reset-key` | add `-ResetKey` (DeepSeek only) |

3. Tell the user the new window is open and that they can `/exit` this one. For DeepSeek, add
   that the window asks for the API key on first use, and that a resumed conversation is sent
   to DeepSeek in full.

The user types the key into the new window. Never ask for it in chat, and never read or print
`~/.claude/deepseek-key.xml`.

## Without the skill

In any terminal, `claude` starts Claude and `deepseek` (`~/.local/bin/deepseek.cmd`) starts
DeepSeek in the current folder. `deepseek` accepts the same options, e.g. `deepseek --continue`.

## Problems

| Symptom | Fix |
|---|---|
| 401 / authentication error on DeepSeek | run again with `reset-key` |
| API error about `thinking` or `signature` after resuming | run again with `fresh` |
| 400 unknown model | compare the model names in `switch.ps1` with the DeepSeek page below |
| Which provider is active? | `/status` shows the base URL and the model |

Source of the DeepSeek values: https://api-docs.deepseek.com/quick_start/agent_integrations/claude_code
