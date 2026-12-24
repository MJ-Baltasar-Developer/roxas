// Prints the unfinished work in one or more repos. Reads only: it does not fetch, switch, or change anything.
import { existsSync, realpathSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { groupFor } from './connect.mjs';

function one(dir) {
  const git = (...a) => { try { return execFileSync('git', ['--no-optional-locks', '-C', dir, '-c', 'core.quotepath=false', ...a], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).trimEnd(); } catch { return ''; } };
  const root = git('rev-parse', '--show-toplevel');
  if (!root) return `## ${dir}\nNot a git repository, or not on this computer.`;
  const lines = s => s.split('\n').filter(Boolean), some = (l, n) => l.slice(0, n).join(', ') + (l.length > n ? `, and ${l.length - n} more` : '');
  const out = [`## ${basename(root)}`, `Path: ${root}`], add = (k, v) => { if (v) out.push(`${k}: ${v}`); };
  const branch = git('branch', '--show-current') || 'detached', up = git('rev-parse', '--abbrev-ref', '@{upstream}');
  const [behind, ahead] = up ? git('rev-list', '--left-right', '--count', '@{upstream}...HEAD').split(/\s+/) : [];
  add('Branch', `${branch}, ${up ? `${ahead} to push, ${behind} to pull from ${up} (as of the last fetch)` : 'no upstream'}`);
  const gitDir = resolve(root, git('rev-parse', '--git-dir'));
  add('In the middle of', [['MERGE_HEAD', 'merge'], ['rebase-merge', 'rebase'], ['rebase-apply', 'rebase'], ['CHERRY_PICK_HEAD', 'cherry-pick'], ['REVERT_HEAD', 'revert'], ['BISECT_LOG', 'bisect']].filter(([f]) => existsSync(join(gitDir, f))).map(x => x[1]).join(', '));
  const dirty = lines(git('status', '--porcelain'));
  add('Uncommitted', `${dirty.length}${dirty.length ? ` (${some(dirty.map(l => l.trim()), 15)})` : ''}`);
  const stash = lines(git('stash', 'list', '--format=%gs, %cr')); add('Stashes', stash.length ? `${stash.length} (${some(stash, 3)})` : '');
  const main = git('symbolic-ref', '--short', 'refs/remotes/origin/HEAD') || ['main', 'master', 'develop'].find(b => git('rev-parse', '--verify', '-q', `refs/heads/${b}`)) || '';
  const open = main ? lines(git('for-each-ref', '--sort=-committerdate', `--no-merged=${main}`, '--format=%(refname:short) (%(committerdate:relative))', 'refs/heads')) : [];
  add('Unmerged branches', some(open, 8));
  const trees = lines(git('worktree', 'list')); add('Worktrees', trees.length > 1 ? some(trees, 5) : '');
  add('Your git name', git('config', 'user.name'));
  add('Roxas notes', ['STATUS.md', '00-codebase.md'].filter(f => existsSync(join(root, 'docs/roxas', f))).map(f => `docs/roxas/${f}`).join(', '));
  out.push('Latest commits:', ...lines(git('log', '-8', '--format=- %h %cs %an: %s')));
  return out.join('\n');
}
export const where = dirs => ['# Unfinished work', ...dirs.map(one)].join('\n\n');
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const here = resolve(process.argv[2] || '.'), g = groupFor(here);
  if (g) console.log(`Connected group: ${g.name}. Its map: ${g.mapped ? join(g.dir, 'MAP.md') : 'not written yet'}\n`);
  console.log(where(g ? g.repos : [here]));
}
