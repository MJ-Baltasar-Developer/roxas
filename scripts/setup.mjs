// Lists and installs the suggested skills. Installs only the pack it is given, at the pinned commits.
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const catalog = JSON.parse(readFileSync(new URL('../catalog/skills.json', import.meta.url), 'utf8'));
const [cmd = 'list', ...rest] = process.argv.slice(2);
const opt = n => { const i = rest.indexOf(n); return i < 0 ? undefined : rest[i + 1]; };
const claudeHome = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude');

function where(skill) {
  if (existsSync(join(process.cwd(), '.claude', 'skills', skill, 'SKILL.md'))) return 'installed (project)';
  if (existsSync(join(claudeHome, 'skills', skill, 'SKILL.md'))) return 'installed (this laptop)';
  return 'not installed';
}
function pluginWhere(id) {
  try { return readFileSync(join(claudeHome, 'plugins', 'installed_plugins.json'), 'utf8').includes(`"${id}"`) ? 'installed' : 'not installed'; }
  catch { return 'not installed'; }
}

export function commands(name, scope) {
  const pack = catalog.packs[name];
  const out = (pack.sources || []).map(s => ['npx', '-y', catalog.installer, 'add',
    `https://github.com/${s.repo}/tree/${s.ref}`, '--skill', ...Object.keys(s.skills),
    '--agent', 'claude-code', scope === 'global' ? '--global' : '--project', '--copy', '--yes', '--no-telemetry']);
  for (const p of pack.plugins || []) {
    out.push(['claude', 'plugin', 'marketplace', 'add', p.marketplace]);
    out.push(['claude', 'plugin', 'install', p.plugin, '--scope', scope === 'global' ? 'user' : 'project']);
  }
  return out;
}

if (cmd === 'list') {
  for (const [name, p] of Object.entries(catalog.packs)) {
    console.log(`\n${name}: ${p.for}`);
    if (p.note) console.log(`  Note: ${p.note}`);
    for (const s of p.sources || []) for (const [k, about] of Object.entries(s.skills)) console.log(`  - ${k}: ${about} [${s.repo}, ${s.license}] ${where(k)}`);
    for (const x of p.plugins || []) console.log(`  - ${x.plugin}: ${x.about} [plugin] ${pluginWhere(x.plugin)}`);
    for (const [k, about] of Object.entries(p.manual || {})) console.log(`  - ${k}: ${about} [manual] ${where(k)}`);
  }
} else if (cmd === 'install') {
  const name = rest[0], scope = opt('--scope');
  if (!catalog.packs[name] || !['global', 'project'].includes(scope)) {
    console.error(`Usage: setup.mjs install <${Object.keys(catalog.packs).join('|')}> --scope <global|project> [--dry-run]`);
    process.exit(2);
  }
  const list = commands(name, scope);
  if (!list.length) { console.log(catalog.packs[name].note); process.exit(0); }
  let failed = 0;
  for (const c of list) {
    if (!c.every(a => /^[\w@.:/-]+$/.test(a))) throw new Error('Unsafe value in the catalog: ' + c.join(' '));
    console.log('> ' + c.join(' '));
    if (rest.includes('--dry-run')) continue;
    // npx and claude are .cmd files on Windows, so they need a shell. The check above keeps that safe.
    const r = spawnSync(c.join(' '), { shell: true, stdio: ['ignore', 'inherit', 'inherit'] });
    if (r.status !== 0) { failed++; console.error(`FAILED (exit ${r.status}): ${c.join(' ')}`); }
  }
  process.exit(failed ? 1 : 0);
} else { console.error('Use "list" or "install".'); process.exit(2); }
