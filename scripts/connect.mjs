// Finds evidence that repos depend on each other, and remembers groups of connected repos in ~/.roxas on this computer.
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOME } from '../world/paths.mjs';

const git = (dir, ...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
const real = p => { try { return realpathSync.native(p); } catch { return resolve(p); } };
const key = p => (process.platform === 'win32' ? real(p).toLowerCase() : real(p));
const rootOf = p => { try { return real(git(p, 'rev-parse', '--show-toplevel').trim()); } catch { throw new Error(`Not a git repository: ${p}`); } };

/** The group that holds this folder: inside one of its repos, or the folder directly above one. */
export function groupFor(project, home = HOME) {
  const here = key(project);
  let names = [];
  try { names = readdirSync(join(home, 'groups')); } catch {}
  for (const n of names) {
    try {
      const dir = join(home, 'groups', n), g = JSON.parse(readFileSync(join(dir, 'group.json'), 'utf8'));
      if (g.repos.some(r => { const k = key(r); return here === k || here.startsWith(k + sep) || dirname(k) === here; })) return { ...g, dir, mapped: existsSync(join(dir, 'MAP.md')) };
    } catch {}
  }
  return null;
}
export function save(name, paths, home = HOME) {
  const slug = name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  if (!slug) throw new Error('The group needs a name with letters or numbers.');
  const dir = join(home, 'groups', slug), file = join(dir, 'group.json'), roots = paths.map(rootOf);
  const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).repos : [];
  const repos = [...new Map([...old, ...roots].map(r => [key(r), r])).values()];
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, JSON.stringify({ name, repos }, null, 2) + '\n');
  return dir;
}

const GENERIC = /^(app|apps|api|web|www|client|server|frontend|backend|core|common|shared|utils?|lib|libs|main|docs?|test|tests|site|website|service|services|project|example|demo|root|package|admin|mobile|database|data|config|infra)$/i;
const NAMES = [
  [/(^|\/)(package|composer)\.json$/, s => [JSON.parse(s).name]],
  [/(^|\/)go\.mod$/, s => [/^module\s+(\S+)/m.exec(s)?.[1]]],
  [/(^|\/)(pyproject|Cargo)\.toml$/, s => [/^\[(?:project|package|tool\.poetry)\][^[]*?^name\s*=\s*["']([^"']+)/ms.exec(s)?.[1]]],
  [/\.csproj$/, (s, f) => [/<PackageId>([^<]+)/.exec(s)?.[1], basename(f, '.csproj')]],
];
/** Names other repos could use for this one: its folder, its remote, and the packages it defines. */
function identities(root) {
  const out = new Set([basename(root)]);
  try { out.add(basename(git(root, 'remote', 'get-url', 'origin').trim().replace(/\\/g, '/')).replace(/\.git$/, '')); } catch {}
  for (const f of git(root, 'ls-files', '-z').split('\0').filter(f => f && !/(^|\/)(node_modules|vendor|fixtures?)\//.test(f))) for (const [match, read] of NAMES) {
    if (match.test(f)) try { for (const n of read(readFileSync(join(root, f), 'utf8'), f)) if (n) out.add(n); } catch {}
  }
  return [...out].filter(n => n.length > 3 && !GENERIC.test(n)).slice(0, 60);
}
export function links(paths) {
  const repos = [...new Map(paths.map(rootOf).map(r => [key(r), r])).values()].map(root => ({ root, ids: identities(root) }));
  const out = ['# Links found by name'];
  for (const from of repos) for (const to of repos) {
    if (from === to) continue;
    const found = [];
    for (const id of to.ids) {
      if (from.ids.includes(id)) continue;
      const word = `(^|[^[:alnum:]_-])${id.replace(/[.[\]{}()*+?^$|\\]/g, '\\$&')}($|[^[:alnum:]_-])`;
      let files = [];
      try { files = git(from.root, 'grep', '-I', '-l', '-z', '-E', '-e', word, '--', '.', ':!*lock*', ':!*.sum').split('\0').filter(Boolean); } catch {} // git grep fails when nothing matches
      if (files.length) found.push(`"${id}" in ${files.slice(0, 5).join(', ')}${files.length > 5 ? ` and ${files.length - 5} more` : ''}`);
    }
    if (found.length) out.push(`- ${basename(from.root)} -> ${basename(to.root)}: ${found.slice(0, 8).join('; ')}`);
  }
  if (out.length === 1) out.push('None. That does not prove they are separate.');
  out.push('', 'Names only. Links through web addresses, databases, queues, or shared files are not detected here.');
  return out.join('\n');
}
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [cmd, ...a] = process.argv.slice(2);
  try {
    if (cmd === 'links' && a.length > 1) console.log(links(a));
    else if (cmd === 'save' && a.length > 1) console.log(save(a[0], a.slice(1)));
    else if (cmd === 'show') { const g = groupFor(a[0] || '.'); console.log(g ? `Group: ${g.name}\nFolder: ${g.dir}\nMAP.md: ${g.mapped ? 'yes' : 'not written yet'}\n${g.repos.map(r => `- ${r}`).join('\n')}` : 'This folder is in no group.'); }
    else throw new Error('Use: links <repo> <repo> ... | save <name> <repo> ... | show [folder]');
  } catch (e) { console.error(e.message); process.exit(1); }
}
