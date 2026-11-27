import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, symlinkSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendMissing, canonicalCandidate } from './update-fnos-ui-path.mjs';

const work = process.env.FNOS_TEST_WORK;
if (!work) throw new Error('Set FNOS_TEST_WORK to a workspace/work directory');
const root = mkdtempSync(join(resolve(work), 'sync-test-'));
const source = join(root, 'source'), bin = join(root, 'bin');
mkdirSync(join(source, 'src'), { recursive: true }); mkdirSync(bin);
for (const f of ['package-lock.json', 'tsconfig.json', 'tsconfig.build.json', 'vite.lib.config.ts']) writeFileSync(join(source, f), '{}');
writeFileSync(join(source, 'src', 'index'), 'source');
writeFileSync(join(source, 'package.json'), '{"name":"fixture","version":"1"}');
writeFileSync(join(source, 'LICENSE'), 'MIT License');
writeFileSync(join(bin, 'npm'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
writeFileSync(join(bin, 'npx'), '#!/bin/sh\nmkdir -p dist\nfor f in index.js index.d.ts components.d.ts extra-components.d.ts style.css; do echo built > dist/$f; done\n', { mode: 0o755 });
const script = new URL('./update-fnos-ui.mjs', import.meta.url).pathname;
const inject = join(root, 'inject.cjs');
writeFileSync(inject, `const fs = require('fs'); const mod = require('module'); const orig = fs.renameSync; fs.renameSync = function(a,b) { if (a === process.env.TEST_OUTPUT && b.endsWith('/original')) { fs.writeFileSync(a + '/changed', 'external'); orig(a,b); if (process.env.TEST_BLOCK) fs.mkdirSync(a); return; } return orig(a,b); }; mod.syncBuiltinESMExports();`);
function run(output, extra = [], env = {}) {
  return spawnSync(process.execPath, [script, '--source', source, '--output', output, ...extra], { encoding: 'utf8', env: { ...process.env, TMPDIR: root, PATH: `${bin}:${process.env.PATH}`, ...env } });
}
function target(name) { const p = join(root, name); mkdirSync(p); writeFileSync(join(p, 'keep'), 'original'); return p; }
test('root path join is pure and preserves the first character', () => assert.equal(appendMissing('/', '/newdir'), '/newdir'));
test('canonical paths resolve missing components and symlink ancestors', () => {
  const real = join(root, 'real'); mkdirSync(real); symlinkSync(real, join(root, 'link'));
  assert.equal(canonicalCandidate(join(real, 'new', 'child')), join(real, 'new', 'child'));
  assert.equal(canonicalCandidate(join(root, 'link', 'new')), join(real, 'new'));
  symlinkSync(join(root, 'missing'), join(root, 'dangling'));
  assert.throws(() => canonicalCandidate(join(root, 'dangling')));
});
test('requires force and rejects source overlap and output symlinks', () => {
  const out = target('force'); assert.notEqual(run(out).status, 0); assert.equal(readFileSync(join(out, 'keep'), 'utf8'), 'original');
  assert.notEqual(run(join(source, 'nested')).status, 0);
  symlinkSync(out, join(root, 'output-link')); assert.notEqual(run(join(root, 'output-link'), ['--force']).status, 0);
});
test('existing lock is not removed', () => {
  const out = target('locked'); const lock = join(root, `.fnos-ui-lock-${createHash('sha256').update(out).digest('hex')}`); mkdirSync(lock); writeFileSync(join(lock, 'owner'), 'other');
  assert.notEqual(run(out, ['--force']).status, 0); assert.equal(readFileSync(join(lock, 'owner'), 'utf8'), 'other');
});
test('build failure preserves output and releases its lock', () => {
  const out = target('build-failure');
  const failBin = join(root, 'fail-bin'); mkdirSync(failBin);
  writeFileSync(join(failBin, 'npm'), '#!/bin/sh\nexit 42\n', { mode: 0o755 });
  const result = run(out, ['--force'], { PATH: `${failBin}:${process.env.PATH}` });
  assert.notEqual(result.status, 0); assert.match(result.stderr, /npm failed/);
  assert.equal(readFileSync(join(out, 'keep'), 'utf8'), 'original');
  const lock = join(root, `.fnos-ui-lock-${createHash('sha256').update(out).digest('hex')}`);
  assert.ok(!readdirSync(root).includes(lock.split('/').pop()));
});
test('changed backup is restored rather than overwritten', () => {
  const out = target('changed'); const result = run(out, ['--force'], { NODE_OPTIONS: `--require=${inject}`, TEST_OUTPUT: out });
  assert.notEqual(result.status, 0); assert.match(result.stderr, /changed before backup/); assert.equal(readFileSync(join(out, 'changed'), 'utf8'), 'external');
});
test('failed restoration reports and retains backup without replacing new output', () => {
  const out = target('blocked'); const result = run(out, ['--force'], { NODE_OPTIONS: `--require=${inject}`, TEST_OUTPUT: out, TEST_BLOCK: '1' });
  assert.notEqual(result.status, 0); assert.match(result.stderr, /restore failed.*backup retained at/);
  const backup = result.stderr.match(/^Error: .*backup retained at ([^\n]+)/m)[1]; assert.equal(readFileSync(join(backup, 'changed'), 'utf8'), 'external'); assert.deepEqual(readdirSync(out), []);
});
test('successful replacement retains the previous tree', () => {
  const out = target('success'); const result = run(out, ['--force']); assert.equal(result.status, 0, result.stderr);
  const backup = result.stdout.match(/Previous output retained at ([^\n]+)/)[1]; assert.equal(readFileSync(join(backup, 'keep'), 'utf8'), 'original'); assert.equal(readFileSync(join(out, 'lib', 'index.js'), 'utf8'), 'built\n');
});
process.on('exit', () => rmSync(root, { recursive: true, force: true }));
