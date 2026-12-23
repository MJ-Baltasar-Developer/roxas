// Prints a compact, factual overview of a repo. Reads git-tracked files only, runs nothing from the project.
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { basename, dirname, extname, join, resolve } from 'node:path';

const CODE = new Set('.js .jsx .ts .tsx .mjs .cjs .mts .vue .svelte .astro .py .rb .php .java .kt .kts .scala .go .rs .c .h .cc .cpp .hpp .cs .fs .swift .m .dart .ex .exs .erl .clj .hs .lua .pl .r .jl .sql .sh .ps1 .gd .html .css .scss'.split(' '));
const SKIP = /(^|\/)(node_modules|vendor|third_party|dist|build|out|target|\.next|coverage|generated|__snapshots__)\//;
const MANIFEST = /(^|\/)(package\.json|pnpm-workspace\.yaml|turbo\.json|nx\.json|pyproject\.toml|requirements[\w.-]*\.txt|Pipfile|go\.mod|Cargo\.toml|pom\.xml|build\.gradle(\.kts)?|Gemfile|composer\.json|pubspec\.yaml|mix\.exs|[^/]+\.(csproj|sln)|project\.godot|Makefile|justfile|Dockerfile|(docker-)?compose[\w.-]*\.ya?ml)$/;
const DOCS = /(^|\/)(README|CONTRIBUTING|ARCHITECTURE|CLAUDE|AGENTS|GLOSSARY|CODING_STANDARDS|CODEOWNERS|SECURITY|CHANGELOG)(\.\w+)?$|(^|\/)(docs?|adr)\/.*\.(md|mdx|rst|adoc)$/i;
const CI = /^(\.github\/workflows\/|\.circleci\/|\.gitlab-ci|azure-pipelines|Jenkinsfile|\.husky\/|\.pre-commit-config|lefthook)/;
const TEST = /(^|\/)(tests?|__tests__|spec|e2e)\/|[._-](test|spec)\.\w+$|(^|\/)test_[^/]+\.py$/i;
const ENV = /(^|\/)\.env\.(example|sample|template)$/;

const count = list => { const m = new Map(); for (const x of list) m.set(x, (m.get(x) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
const some = (list, n) => list.slice(0, n).join(', ') + (list.length > n ? `, and ${list.length - n} more` : '');

export function scan(start) {
  const git = (dir, ...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
  let root;
  try { root = git(start, 'rev-parse', '--show-toplevel').trim(); } catch { throw new Error(`Not a git repository: ${start}`); }
  const files = git(root, 'ls-files', '-z').split('\0').filter(Boolean);
  const own = files.filter(f => !SKIP.test(f)), code = own.filter(f => CODE.has(extname(f).toLowerCase()));
  const out = [`# Scan: ${basename(root)}`];
  const add = (k, v) => { if (v) out.push(`${k}: ${v}`); };
  let commits = 0;
  try { add('Commit', git(root, 'log', '-1', '--format=%h, %cs').trim()); commits = +git(root, 'rev-list', '--count', 'HEAD'); } catch { add('Commit', 'none yet'); }
  add('Branch', git(root, 'branch', '--show-current').trim() || 'detached');
  add('Uncommitted files', String(git(root, 'status', '--porcelain').split('\n').filter(Boolean).length));
  add('History', `${commits} commits`);
  let lines = 0, skipped = 0;
  for (const f of code) { try { const p = join(root, f); if (statSync(p).size > 1e6) { skipped++; continue; } lines += readFileSync(p, 'utf8').split('\n').length; } catch { skipped++; } }
  add('Tracked files', `${files.length} (${code.length} code files, about ${lines} lines${skipped ? `, ${skipped} not counted` : ''})`);
  add('Languages', some(count(code.map(f => extname(f).toLowerCase())).map(([e, n]) => `${e} ${n}`), 10));
  add('Folders with code', some(count(code.map(f => dirname(f).split('/').slice(0, 2).join('/'))).map(([d, n]) => `${d} ${n}`), 18));
  add('Test files', String(code.filter(f => TEST.test(f)).length));
  const manifests = own.filter(f => MANIFEST.test(f)).sort((a, b) => a.split('/').length - b.split('/').length);
  add('Manifests', some(manifests, 15));
  add('CI and git hooks', some(files.filter(f => CI.test(f)), 12));
  add('Guides and docs', some(own.filter(f => DOCS.test(f)).sort((a, b) => a.split('/').length - b.split('/').length), 25));
  const envs = own.filter(f => ENV.test(f));
  for (const f of envs.slice(0, 3)) try { add(`Names in ${f}`, some([...readFileSync(join(root, f), 'utf8').matchAll(/^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=/gm)].map(m => m[1]), 40)); } catch {}
  for (const f of manifests.filter(f => basename(f) === 'package.json').slice(0, 5)) {
    try {
      const p = JSON.parse(readFileSync(join(root, f), 'utf8'));
      out.push(`\n## ${f}`);
      for (const [k, v] of Object.entries(p.scripts || {}).slice(0, 25)) out.push(`- ${k}: ${String(v).slice(0, 140)}`);
      add('Dependencies', some(Object.keys(p.dependencies || {}), 30)); add('Dev dependencies', some(Object.keys(p.devDependencies || {}), 20));
    } catch {}
  }
  if (commits) {
    const present = new Set(code);
    const hot = count(git(root, 'log', '-n', '500', '--no-merges', '--name-only', '--format=', '-z').split(/[\0\n]/).filter(f => present.has(f))).slice(0, 12);
    if (hot.length) out.push('\n## Most changed (last 500 commits)', ...hot.map(([f, n]) => `- ${f} (${n})`));
  }
  return out.join('\n');
}
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  try { console.log(scan(resolve(process.argv[2] || '.'))); } catch (e) { console.error(e.message); process.exit(1); }
}
