# agent-tools

Small tools and skills for working with AI coding agents. No dependencies.

| | What it does |
|---|---|
| [tools/model-usage](tools/model-usage/model-usage.mjs) | Counts what each AI model did for you in Claude Code, and what it would cost at list price |
| [skills/model-usage](skills/model-usage/SKILL.md) | Lets Claude Code run the counter and explain the result |
| [skills/switch-provider](skills/switch-provider/SKILL.md) | Switches Claude Code between Claude and DeepSeek (Windows) |
| [skills/boss-fight](skills/boss-fight/SKILL.md) | Before a merge, you explain the change to your agent. Later it quizzes you again |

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

## Switch between Claude and DeepSeek

Windows only. You need a [DeepSeek API key](https://platform.deepseek.com/api_keys).

1. Copy `skills/switch-provider` into `~/.claude/skills/`.
2. Copy `deepseek.cmd` from that folder into a folder on your `PATH`, for example `~/.local/bin`.

Then `claude` starts Claude and `deepseek` starts DeepSeek, both in Claude Code. Inside a session,
`/switch-provider deepseek` or `/switch-provider claude` opens a new window with a copy of the
conversation.

- **Your key** is asked for once and stored encrypted for your Windows account.
- **Resuming sends the whole conversation to the other provider.** Add `fresh` to start without it.
- DeepSeek runs at maximum effort, as its
  [guide](https://api-docs.deepseek.com/quick_start/agent_integrations/claude_code) recommends.

## Boss fight

Your agent writes the code, but do you still know why it works? With this skill it asks you one question before a merge,
for example: "Why do we write *sending* to the database before we post, and not after?" You answer in your own words.
If the answer misses the reason, it explains the point differently and asks something smaller.

Copy `skills/boss-fight` into `.claude/skills/` of a project, or into `~/.claude/skills/` for all of them.

| | |
|---|---|
| `/boss-fight` | One question about the change you are about to merge |
| `/boss-fight rematch` | Three questions about changes that are already merged |

- **It is not a lock.** It is an instruction for the agent, and you can always merge yourself.
- **It checks one point, not everything.** It does not replace a code review.

## Tests

```bash
npm test
```

Made for [Deep Build Lab](https://www.youtube.com/@deepbuildlab). Unofficial. Not affiliated with
DeepSeek or Anthropic. MIT license.
