# agent-tools

Small tools and skills for working with AI coding agents. No dependencies.

| | What it does |
|---|---|
| [tools/model-usage](tools/model-usage/model-usage.mjs) | Counts what each AI model did for you in Claude Code, and what it would cost at list price |
| [skills/model-usage](skills/model-usage/SKILL.md) | Lets Claude Code run the counter and explain the result |
| [skills/deepseek-setup](skills/deepseek-setup/SKILL.md) | Adds a `deepseek` command that starts Claude Code with DeepSeek, then deletes itself |

## Count your own split

```bash
npx github:TomStoryAI/agent-tools
```

You need [Node](https://nodejs.org) 20 or newer and a Claude Code history on your computer. Example:

```text
DeepSeek  ████████████████████████████    93 % of answers, 17 % of price
Claude    ██                              7 % of answers, 83 % of price

15270 answers, $197.57 at API list prices. Not an invoice.
```

Above that you get a table with every model. Options: `--json`, `--out result.json` and
`--until 2026-12-23T18:00:00Z`.

### Good to know

- **Private:** it only reads `~/.claude/projects` on your computer and sends nothing anywhere. It
  prints totals, no prompts and no project names.
- **List prices, not your bill.** Subscriptions and discounts are not included. Prices were read on
  December 23, 2026 from [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing/) and
  [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing). DeepSeek's peak hours count
  double.
- **An answer** is one reply of the model. One task usually takes many.
- Models without a known price are counted and shown as `unknown`. Pull requests with prices are
  welcome: they are at the top of `model-usage.mjs`.

## Use the skill

Copy `skills/model-usage` into `~/.claude/skills/` and ask Claude Code something like "how much of my
work does each model do?".

## Add a `deepseek` command

You need Claude Code and a [DeepSeek API key](https://platform.deepseek.com/api_keys). Copy
`skills/deepseek-setup` into `~/.claude/skills/` and type `/deepseek-setup` in Claude Code. Or run
`install.ps1` (Windows) or `install.sh` (macOS, Linux, WSL) from that folder yourself.

It asks for your key, checks that DeepSeek answers and then deletes the installed skill, because you no
longer need it:

```bash
claude                                 # Claude Code with Claude, as before
deepseek                               # Claude Code with DeepSeek
deepseek --continue --fork-session     # take the last conversation along
deepseek -p "Review the last commit"   # one question, also from inside a Claude session
```

- **Your key** is encrypted for your account on Windows. On macOS and Linux it is a plain text file that
  only you can read.
- **`--continue` sends the whole conversation to the other provider.**
- DeepSeek runs at maximum effort, as its
  [guide](https://api-docs.deepseek.com/quick_start/agent_integrations/claude_code) recommends.

## Tests

```bash
npm test
```

Made for [Deep Build Lab](https://www.youtube.com/@deepbuildlab). Unofficial. Not affiliated with
DeepSeek or Anthropic. MIT license.
