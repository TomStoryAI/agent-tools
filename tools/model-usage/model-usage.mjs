#!/usr/bin/env node
/**
 * What did each AI model do for you, and what would it cost at list price?
 *
 * Reads your local Claude Code history (~/.claude/projects) and prints totals:
 * answers, tool calls, tokens and price per model. Nothing leaves your computer,
 * and no prompt or project name is printed. Needs Node 20 or newer, no install.
 *
 *   npx github:TomStoryAI/agent-tools             table
 *   ... --json                                    everything as JSON
 *   ... --out result.json                         write the JSON to a file
 *   ... --until 2026-12-23T18:00:00Z              stop counting there
 */
import { createReadStream, existsSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const claude = (miss, hit, out) => ({ miss, hit, write5m: miss * 1.25, write1h: miss * 2, out });

/**
 * USD per 1M tokens, read on 2026-12-23. Models that are not listed are counted
 * and shown without a price.
 * https://api-docs.deepseek.com/quick_start/pricing/
 * https://platform.claude.com/docs/en/about-claude/pricing
 */
export const PRICES = {
  // Off-peak prices; DeepSeek doubles them in its peak hours.
  'deepseek-flash': { miss: 0.15, hit: 0.003, out: 0.6, peak: 2 },
  'deepseek-v4-pro': { miss: 0.66, hit: 0.022, out: 1.98, peak: 2 },
  'claude-fable-5-2': claude(8, 0.2, 40),
  'claude-opus-5-6': claude(4, 0.2, 20),
  'claude-opus-5-5': claude(4, 0.2, 20),
  'claude-opus-5': claude(5, 0.5, 25),
  'claude-sonnet-5-6': claude(2, 0.1, 10),
  'claude-sonnet-5-5': claude(2, 0.1, 10),
  'claude-sonnet-5': claude(2, 0.2, 10),
};
const SAME_AS = { 'deepseek-v4-flash': 'deepseek-flash' };

/** DeepSeek's peak: Monday to Friday, 01:00-04:00 and 06:00-10:00 UTC. */
export function isPeak(iso) {
  const date = new Date(iso);
  const hour = date.getUTCHours();
  const weekday = date.getUTCDay() >= 1 && date.getUTCDay() <= 5;
  return weekday && ((hour >= 1 && hour < 4) || (hour >= 6 && hour < 10));
}

/** Price of one answer in USD, or undefined for a model without a known price. */
export function priceOf(model, usage, at) {
  const price = PRICES[model];
  if (!price) return undefined;
  const write = usage.cache_creation_input_tokens ?? 0;
  const write1h = usage.cache_creation?.ephemeral_1h_input_tokens ?? 0;
  const usd =
    ((usage.input_tokens ?? 0) * price.miss +
      (usage.cache_read_input_tokens ?? 0) * price.hit +
      (write - write1h) * (price.write5m ?? price.miss) +
      write1h * (price.write1h ?? price.miss) +
      (usage.output_tokens ?? 0) * price.out) /
    1e6;
  return usd * (price.peak && isPeak(at) ? price.peak : 1);
}

/**
 * One answer is stored as several lines and copied into resumed sessions, so
 * answers are counted by their id and the last usage entry wins.
 */
export async function readAnswers(folder, until) {
  const answers = new Map();
  const files = readdirSync(folder, { recursive: true }).filter((name) => name.endsWith('.jsonl'));
  for (const file of files) {
    for await (const line of createInterface({ input: createReadStream(join(folder, file)) })) {
      if (!line.includes('"assistant"')) continue;
      let entry;
      try {
        entry = JSON.parse(line);
      } catch {
        continue;
      }
      const message = entry.message;
      if (entry.type !== 'assistant' || !message?.id || !message.usage) continue;
      if (message.model === '<synthetic>' || !entry.timestamp || entry.timestamp > until) continue;
      const answer = answers.get(message.id) ?? {
        model: SAME_AS[message.model] ?? message.model,
        at: entry.timestamp,
        tools: new Set(),
      };
      answer.usage = message.usage;
      for (const part of message.content ?? []) {
        if (part.type === 'tool_use') answer.tools.add(part.id);
      }
      answers.set(message.id, answer);
    }
  }
  return [...answers.values()];
}

const round = (value, digits = 2) => Number(value.toFixed(digits));

export function summarise(answers, until) {
  const models = {};
  const days = {};
  for (const { model, at, usage, tools } of answers) {
    models[model] ??= {
      answers: 0,
      toolCalls: 0,
      inputTokens: 0,
      cachedTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 0,
      usd: PRICES[model] ? 0 : null,
    };
    const sum = models[model];
    sum.answers += 1;
    sum.toolCalls += tools.size;
    sum.inputTokens += usage.input_tokens ?? 0;
    sum.cachedTokens += usage.cache_read_input_tokens ?? 0;
    sum.cacheWriteTokens += usage.cache_creation_input_tokens ?? 0;
    sum.outputTokens += usage.output_tokens ?? 0;
    if (sum.usd !== null) sum.usd += priceOf(model, usage, at);
    const day = at.slice(0, 10);
    days[day] ??= {};
    days[day][model] = (days[day][model] ?? 0) + 1;
  }
  for (const sum of Object.values(models)) if (sum.usd !== null) sum.usd = round(sum.usd);
  return {
    from: answers.map(({ at }) => at).sort()[0] ?? until,
    until,
    method:
      'Answers by unique message id in the local Claude Code history. Price = tokens times API list price, DeepSeek with its peak hours. Not an invoice.',
    prices: PRICES,
    models,
    days: Object.fromEntries(Object.entries(days).sort(([a], [b]) => a.localeCompare(b))),
  };
}

function printTable({ from, until, models }) {
  const rows = Object.entries(models).sort(([, a], [, b]) => b.answers - a.answers);
  const answers = rows.reduce((sum, [, model]) => sum + model.answers, 0);
  const usd = rows.reduce((sum, [, model]) => sum + (model.usd ?? 0), 0);
  const share = (part, whole) => `${whole ? Math.round((part / whole) * 100) : 0} %`;
  console.log(`Your AI answers, ${from.slice(0, 10)} to ${until.slice(0, 10)}\n`);
  console.table(
    rows.map(([model, sum]) => ({
      model,
      answers: sum.answers,
      'of answers': share(sum.answers, answers),
      'list price': sum.usd === null ? 'unknown' : `$${sum.usd.toFixed(2)}`,
      'of price': sum.usd === null ? '-' : share(sum.usd, usd),
      'per answer': sum.usd === null ? '-' : `$${(sum.usd / sum.answers).toFixed(4)}`,
    })),
  );
  const makers = { DeepSeek: 'deepseek', Claude: 'claude' };
  for (const [maker, prefix] of Object.entries(makers)) {
    const own = rows.filter(([model]) => model.startsWith(prefix));
    const count = own.reduce((sum, [, model]) => sum + model.answers, 0);
    const price = own.reduce((sum, [, model]) => sum + (model.usd ?? 0), 0);
    const bar = '█'.repeat(answers ? Math.round((count / answers) * 30) : 0);
    console.log(
      `${maker.padEnd(9)} ${bar.padEnd(31)} ${share(count, answers)} of answers, ${share(price, usd)} of price`,
    );
  }
  console.log(`\n${answers} answers, $${usd.toFixed(2)} at API list prices. Not an invoice.`);
}

async function main() {
  const option = (name) => {
    const i = process.argv.indexOf(name);
    return i > 0 ? process.argv[i + 1] : undefined;
  };
  const until = option('--until') ?? new Date().toISOString();
  const folder = join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude'), 'projects');
  if (!existsSync(folder)) {
    console.error(`No Claude Code history found in ${folder}`);
    process.exitCode = 1;
    return;
  }
  const report = summarise(await readAnswers(folder, until), until);
  const json = `${JSON.stringify(report, null, 2)}\n`;
  if (option('--out')) writeFileSync(option('--out'), json);
  if (process.argv.includes('--json')) console.log(json);
  else printTable(report);
}

// npx starts this file through a link, so compare real paths.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
