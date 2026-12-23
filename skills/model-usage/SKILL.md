---
name: model-usage
description: Use when the user asks how much of their work each AI model does, what their Claude Code usage would cost at API list prices, or how their split between models such as DeepSeek and Claude looks.
---

# Model usage

1. Run `npx github:TomStoryAI/agent-tools --json`. It reads the local Claude Code history and sends
   nothing anywhere.
2. Report for each model: answers, share of answers, list price and price per answer. `usd: null`
   means the price is unknown, so say that instead of guessing.
3. Say that these are API list prices and not an invoice.
4. The numbers show how work was split, not which model is better: the models usually got different
   jobs. Do not turn them into a quality ranking.
