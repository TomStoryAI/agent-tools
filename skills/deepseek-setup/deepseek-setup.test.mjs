import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { test } from 'node:test';

// A fake home and a fake `claude` that prints its arguments and environment. Nothing is sent anywhere.
const windows = process.platform === 'win32';
const gitBash = 'C:\\Program Files\\Git\\bin\\bash.exe';

function setup(t, reply) {
  const home = mkdtempSync(join(tmpdir(), 'deepseek-setup-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const skill = join(home, '.claude', 'skills', 'deepseek-setup');
  const bin = join(home, '.local', 'bin');
  cpSync(import.meta.dirname, skill, { recursive: true });
  mkdirSync(bin, { recursive: true });
  if (windows) writeFileSync(join(bin, 'claude.cmd'), `@echo ${reply}\r\n@echo ARGS %*\r\n@set\r\n`);
  else {
    writeFileSync(join(bin, 'claude'), `#!/bin/sh\necho ${reply}\necho "ARGS $*"\nenv\n`);
    chmodSync(join(bin, 'claude'), 0o755);
  }
  const clean = Object.entries(process.env).filter(
    ([name]) => !/^(path|home|userprofile|psmodulepath|anthropic.*|claude.*)$/i.test(name),
  );
  const env = {
    ...Object.fromEntries(clean),
    PATH: bin + delimiter + process.env.PATH,
    HOME: home,
    USERPROFILE: home,
    ANTHROPIC_API_KEY: 'anthropic-key',
    CLAUDE_CODE_SESSION_ID: 'outer-session',
  };
  const run = (file, args, input = '') => {
    const r = spawnSync(file, args, { env, input, encoding: 'utf8' });
    return { status: r.status, out: r.stdout + r.stderr };
  };
  const powershell = (...args) => run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', ...args]);
  const keyFile = join(home, '.claude', windows ? 'deepseek-key.xml' : 'deepseek-key');
  if (windows) {
    powershell('-Command', `ConvertTo-SecureString 'test-key' -AsPlainText -Force | Export-Clixml '${keyFile}'`);
  }
  // On macOS and Linux the key is typed in, which also covers the prompt.
  const install = () =>
    windows ? powershell('-File', join(skill, 'install.ps1')) : run('bash', [join(skill, 'install.sh')], 'test-key\n');
  return { skill, bin, keyFile, run, install };
}

function checkCommand({ status, out }) {
  assert.equal(status, 0, out);
  assert.match(out, /ARGS --model "?deepseek-flash\[1m\]"? --continue -p hello/);
  assert.match(out, /ANTHROPIC_BASE_URL=https:\/\/api\.deepseek\.com\/anthropic/);
  assert.match(out, /ANTHROPIC_AUTH_TOKEN=test-key/);
  assert.doesNotMatch(out, /ANTHROPIC_API_KEY=|CLAUDE_CODE_SESSION_ID=/);
}

test('installs the command, deletes the skill, and the command still works', (t) => {
  const s = setup(t, 'OK');
  const { status, out } = s.install();
  assert.equal(status, 0, out);
  assert.equal(existsSync(s.skill), false);
  const args = ['--continue', '-p', 'hello'];
  checkCommand(windows ? s.run('cmd.exe', ['/c', 'deepseek', ...args]) : s.run(join(s.bin, 'deepseek'), args));
  if (windows && existsSync(gitBash)) checkCommand(s.run(gitBash, ['-c', 'deepseek --continue -p hello']));
});

test('keeps the skill when DeepSeek does not answer', (t) => {
  const s = setup(t, 'Unauthorized');
  const { status, out } = s.install();
  assert.equal(status, 1, out);
  assert.match(out, /Not finished/);
  assert.equal(existsSync(join(s.skill, 'SKILL.md')), true);
  // A key typed in during this run is dropped, an older one is kept.
  assert.equal(existsSync(s.keyFile), windows);
});
