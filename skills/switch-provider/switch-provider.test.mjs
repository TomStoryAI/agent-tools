import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';

// A fake `claude` prints its arguments and environment. Nothing is sent anywhere.
const skip = process.platform !== 'win32' && 'Windows only';
const id = '11111111-2222-3333-4444-555555555555';
let root, home, skill, env;

const powershell = (args) =>
  execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', ...args], {
    env,
    encoding: 'utf8',
  });

before(() => {
  if (skip) return;
  root = mkdtempSync(join(tmpdir(), 'switch-provider-'));
  home = join(root, 'home');
  skill = join(home, '.claude', 'skills', 'switch-provider');
  const bin = join(root, 'bin');
  mkdirSync(bin);
  cpSync(import.meta.dirname, skill, { recursive: true });
  writeFileSync(join(bin, 'claude.cmd'), '@echo ARGS %*\r\n@set\r\n');
  writeFileSync(join(home, '.claude', 'settings.json'), '{"model":"my-claude-model"}');
  const base = Object.fromEntries(
    Object.entries(process.env).filter(([k]) => !/^(path|userprofile|psmodulepath|anthropic.*|claude.*)$/i.test(k)),
  );
  env = {
    ...base,
    PATH: `${bin};${process.env.PATH}`,
    USERPROFILE: home,
    ANTHROPIC_API_KEY: 'anthropic-key',
    CLAUDE_CODE_SESSION_ID: id,
  };
  const keyFile = join(home, '.claude', 'deepseek-key.xml');
  powershell(['-Command', `ConvertTo-SecureString 'test-key' -AsPlainText -Force | Export-Clixml '${keyFile}'`]);
});

after(() => root && rmSync(root, { recursive: true, force: true }));

test('deepseek command sets the provider and passes options on', { skip }, () => {
  const out = execFileSync('cmd.exe', ['/c', join(skill, 'deepseek.cmd'), '--continue', '-p', 'hello'], {
    env,
    encoding: 'utf8',
  });
  assert.match(out, /ARGS --model deepseek-flash\[1m\] --continue -p hello/);
  assert.match(out, /ANTHROPIC_BASE_URL=https:\/\/api\.deepseek\.com\/anthropic/);
  assert.match(out, /ANTHROPIC_AUTH_TOKEN=test-key/);
  assert.doesNotMatch(out, /ANTHROPIC_API_KEY=/);
  assert.doesNotMatch(out, /CLAUDE_CODE_SESSION_ID=/);
});

test('switching back removes the DeepSeek values and resumes a copy', { skip }, () => {
  Object.assign(env, { ANTHROPIC_BASE_URL: 'https://api.deepseek.com/anthropic', ANTHROPIC_AUTH_TOKEN: 'x' });
  const out = powershell(['-File', join(skill, 'switch.ps1'), 'claude', '-SessionId', id]);
  assert.match(out, new RegExp(`ARGS --model my-claude-model --resume ${id} --fork-session`));
  assert.doesNotMatch(out, /ANTHROPIC_(BASE_URL|AUTH_TOKEN)=/);
  assert.match(out, /ANTHROPIC_API_KEY=anthropic-key/);
});
