import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isPeak, priceOf, readAnswers, summarise } from './model-usage.mjs';

const folders = [];
afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

const line = (id, model, usage, timestamp = '2026-12-20T12:00:00Z') =>
  JSON.stringify({ type: 'assistant', timestamp, message: { id, model, usage, content: [] } });

function history(files) {
  const folder = mkdtempSync(join(tmpdir(), 'model-usage-'));
  folders.push(folder);
  for (const [name, lines] of Object.entries(files)) {
    mkdirSync(join(folder, name), { recursive: true });
    writeFileSync(join(folder, name, 'session.jsonl'), lines.join('\n'));
  }
  return folder;
}

const close = (value, expected) => assert.ok(Math.abs(value - expected) < 1e-9, `${value} is not ${expected}`);

const UNTIL = '2026-12-23T00:00:00Z';

describe('model usage', () => {
  it('counts an answer once, even when it is streamed and copied into a resumed session', async () => {
    const folder = history({
      a: [
        line('m1', 'deepseek-flash', { output_tokens: 5 }),
        line('m1', 'deepseek-flash', { output_tokens: 1_000_000 }),
      ],
      b: [line('m1', 'deepseek-flash', { output_tokens: 1_000_000 }), 'broken "assistant" line'],
    });
    const { models } = summarise(await readAnswers(folder, UNTIL), UNTIL);
    assert.equal(models['deepseek-flash'].answers, 1);
    assert.equal(models['deepseek-flash'].usd, 0.6);
  });

  it('merges the old Flash name, stops at the cut-off and counts per day', async () => {
    const folder = history({
      a: [
        line('m1', 'deepseek-v4-flash', {}, '2026-12-20T12:00:00Z'),
        line('m2', 'deepseek-flash', {}, '2026-12-21T12:00:00Z'),
        line('m3', 'deepseek-flash', {}, '2026-12-24T12:00:00Z'),
      ],
    });
    const report = summarise(await readAnswers(folder, UNTIL), UNTIL);
    assert.equal(report.models['deepseek-flash'].answers, 2);
    assert.deepEqual(report.days, {
      '2026-12-20': { 'deepseek-flash': 1 },
      '2026-12-21': { 'deepseek-flash': 1 },
    });
  });

  it('shows models without a known price instead of hiding them', async () => {
    const folder = history({ a: [line('m1', 'some-new-model', { output_tokens: 9 })] });
    const { models } = summarise(await readAnswers(folder, UNTIL), UNTIL);
    assert.equal(models['some-new-model'].answers, 1);
    assert.equal(models['some-new-model'].usd, null);
  });

  it('prices cache hits, cache writes and DeepSeek peak hours', () => {
    const million = 1_000_000;
    const at = '2026-12-21T12:00:00Z';
    close(priceOf('claude-opus-5-6', { cache_read_input_tokens: million }, at), 0.2);
    close(
      priceOf(
        'claude-opus-5-6',
        {
          cache_creation_input_tokens: 2 * million,
          cache_creation: { ephemeral_1h_input_tokens: million },
        },
        at,
      ),
      13,
    );
    assert.equal(isPeak('2026-12-21T06:30:00Z'), true);
    assert.equal(isPeak('2026-12-20T06:30:00Z'), false);
    close(
      priceOf('deepseek-flash', { output_tokens: million }, '2026-12-21T06:30:00Z'),
      1.2,
    );
  });
});
