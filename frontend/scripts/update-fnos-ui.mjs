// Explicitly sync a selected upstream snapshot without modifying it.
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync, rmdirSync, renameSync, realpathSync, lstatSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join, dirname, relative, isAbsolute } from 'node:path';
import { canonicalCandidate } from './update-fnos-ui-path.mjs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const usage = 'Usage: node scripts/update-fnos-ui.mjs --source <directory> [--license <same-upstream MIT license>] [--output <directory>] [--force]';
const args = process.argv.slice(2), options = {};
if (args.length === 1 && args[0] === '--help') { console.log(usage); process.exit(0); }
for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (!['--source', '--license', '--output', '--force'].includes(arg) || Object.hasOwn(options, arg)) throw new Error(`Invalid or duplicate argument: ${arg}\n${usage}`);
  if (arg === '--force') options[arg] = true;
  else {
    const value = args[++i];
    if (!value || value.startsWith('--')) throw new Error(`Missing value for ${arg}\n${usage}`);
    options[arg] = value;
  }
}
if (!options['--source']) throw new Error(usage);
const source = realpathSync(resolve(options['--source']));
const requested = resolve(options['--output'] || fileURLToPath(new URL('../vendor/fnos-ui', import.meta.url)));
// Resolve existing ancestors as well, so symlinks cannot hide overlapping paths.
const output = canonicalCandidate(requested);
if (dirname(output) === output) throw new Error('Output must not be a filesystem root');
function contains(a, b) { const r = relative(a, b); return r === '' || (!r.startsWith('..' + '/') && r !== '..' && !isAbsolute(r)); }
if (contains(source, output) || contains(output, source)) throw new Error('Source and output must not overlap');
if (existsSync(requested) && lstatSync(requested).isSymbolicLink()) throw new Error('Output must not be a symlink');
if (existsSync(output) && !options['--force']) throw new Error('Output exists; use --force to explicitly replace managed files after reviewing the target.');
const license = resolve(options['--license'] || join(source, 'LICENSE'));
const licenseBytes = readFileSync(license);
if (!licenseBytes.toString('utf8').includes('MIT License')) throw new Error('Expected the MIT license granted by the same upstream project.');
const files = ['package.json', 'package-lock.json', 'tsconfig.json', 'tsconfig.build.json', 'vite.lib.config.ts', 'src'];
// The sibling lock serializes cooperating invocations for this canonical target.
mkdirSync(dirname(output), { recursive: true });
const lock = join(dirname(output), `.fnos-ui-lock-${createHash('sha256').update(output).digest('hex')}`);
mkdirSync(lock); // EEXIST means another invocation or a stale lock; never remove it.
const lockStat = lstatSync(lock);
let temp, stage, backup;
try {
temp = mkdtempSync(join(tmpdir(), 'netbird-fnos-ui-'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function digestTree(dir) {
  const h = createHash('sha256');
  function visit(path, name) {
    const st = lstatSync(path);
    if (st.isSymbolicLink()) throw new Error(`Source symlink is not supported: ${name}`);
    if (st.isDirectory()) { for (const entry of readdirSync(path).sort()) visit(join(path, entry), name ? `${name}/${entry}` : entry); }
    else if (st.isFile()) { const data = readFileSync(path); h.update(`${name}\0${data.length}\0`); h.update(data); }
    else throw new Error(`Unsupported source entry: ${name}`);
  }
  for (const file of files) visit(join(dir, file), file);
  return h.digest('hex');
}
function outputDigest(dir) {
  const h = createHash('sha256');
  function visit(path, name) {
    const st = lstatSync(path);
    if (st.isSymbolicLink()) throw new Error(`Output symlinks are not supported: ${name}`);
    h.update(`${name}\0${st.mode}\0${st.uid}\0${st.gid}\0${st.dev}\0${st.ino}\0${st.nlink}\0${st.mtimeMs}\0`);
    if (st.isDirectory()) for (const entry of readdirSync(path).sort()) visit(join(path, entry), `${name}/${entry}`);
    else if (st.isFile()) { const data = readFileSync(path); h.update(`${data.length}\0`); h.update(data); }
    else throw new Error(`Unsupported output entry: ${name}`);
  }
  visit(dir, '.'); return h.digest('hex');
}
const originalOutput = existsSync(output) ? outputDigest(output) : null;
function run(command, argv) {
  const result = spawnSync(command, argv, { cwd: temp, stdio: 'inherit', env: process.env });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} failed (${result.status})`);
}
try {
  const sourceDigest = digestTree(source);
  for (const file of files) cpSync(join(source, file), join(temp, file), { recursive: true });
  if (digestTree(temp) !== sourceDigest) throw new Error('Source changed while copying');
  run('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund']);
  run('npx', ['--no-install', 'vite', 'build', '--config', 'vite.lib.config.ts']);
  run('npx', ['--no-install', 'tsc', '-p', 'tsconfig.build.json']);
  const built = ['index.js', 'index.d.ts', 'components.d.ts', 'extra-components.d.ts', 'style.css'];
  for (const file of built) if (!existsSync(join(temp, 'dist', file))) throw new Error(`Missing built file: ${file}`);
  const pkg = JSON.parse(readFileSync(join(temp, 'package.json'), 'utf8'));
  mkdirSync(dirname(output), { recursive: true });
  stage = mkdtempSync(join(dirname(output), '.fnos-ui-stage-'));
  if (existsSync(output)) cpSync(output, stage, { recursive: true });
  mkdirSync(join(stage, 'lib'), { recursive: true });
  for (const file of built) cpSync(join(temp, 'dist', file), join(stage, 'lib', file));
  writeFileSync(join(stage, 'LICENSE'), licenseBytes);
  writeFileSync(join(stage, 'SOURCE.json'), JSON.stringify({ name: pkg.name, version: pkg.version, sourceSha256: sourceDigest, licenseSha256: hash(licenseBytes), builtSha256: Object.fromEntries(built.map(file => [file, hash(readFileSync(join(temp, 'dist', file)))])) }, null, 2) + '\n');
  // Refuse to overwrite changes made while the build was running.
  if ((existsSync(output) ? outputDigest(output) : null) !== originalOutput) throw new Error('Output changed during build; refusing overwrite');
  // Rename within the same filesystem; preserve the old directory for rollback.
  if (existsSync(output)) {
    if (!options['--force']) throw new Error('Output appeared during build; refusing overwrite');
    const backupDir = mkdtempSync(join(dirname(output), '.fnos-ui-backup-'));
    backup = join(backupDir, 'original');
    renameSync(output, backup);
  }
  function restore(error) {
    if (!backup) throw error;
    try {
      // Never knowingly replace anything that appeared at the destination.
      try { lstatSync(output); throw new Error('output path is occupied'); }
      catch (e) { if (e.code !== 'ENOENT') throw e; }
      renameSync(backup, output);
      backup = undefined;
    } catch (restoreError) {
      throw new Error(`${error.message}; restore failed: ${restoreError.message}; backup retained at ${backup}`, { cause: error });
    }
    throw error;
  }
  if (backup) {
    try {
      if (outputDigest(backup) !== originalOutput) throw new Error('Output changed before backup; refusing overwrite');
    } catch (error) { restore(error); }
  }
  try {
    try { lstatSync(output); throw new Error('Output appeared before installation; refusing overwrite'); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    renameSync(stage, output); stage = undefined;
  } catch (error) { restore(error); }
  // Keep the backup: a non-cooperating writer may still hold it open.
  if (backup) console.log(`Previous output retained at ${backup}`);
  console.log(`Updated ${output}; review the generated files and run NetBird checks.`);
} finally {
  if (stage) rmSync(stage, { recursive: true, force: true });
  rmSync(temp, { recursive: true, force: true });
}
} finally {
  // Only remove the exact lock directory this invocation created, and only if empty.
  try {
    const current = lstatSync(lock);
    if (current.dev === lockStat.dev && current.ino === lockStat.ino) rmdirSync(lock);
  } catch (error) {
    if (error.code !== 'ENOENT') console.error(`Could not remove lock ${lock}: ${error.message}`);
  }
}
