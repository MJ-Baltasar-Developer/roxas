// Gives the main chat its role as Roxas, and points it to what this project already has. Silent outside code projects.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { groupFor } from '../scripts/connect.mjs';

const env = process.env, project = env.CLAUDE_PROJECT_DIR || process.cwd(), dir = join(project, 'docs', 'roxas');
let source = '';
try { source = JSON.parse(readFileSync(0, 'utf8')).source; } catch {}
const automated = env.CLAUDE_CODE_REMOTE === 'true' || env.CLAUDE_CODE_ENTRYPOINT === 'sdk-cli'; // cloud, or claude -p
const leads = env.ROXAS_LEAD !== 'off';
const status = existsSync(join(dir, 'STATUS.md')), map = existsSync(join(dir, '00-codebase.md'));
const note = status ? 'docs/roxas/STATUS.md' : existsSync(join(project, 'HANDOFF.md')) ? 'HANDOFF.md' : '';
const git = (...a) => { const r = spawnSync('git', ['-C', project, ...a], { encoding: 'utf8', timeout: 2000, windowsHide: true }); return r.status === 0 ? r.stdout.trim() : ''; };
let group = null;
try { group = groupFor(project); } catch {}
const out = [];

if (leads && (status || map || group)) out.push(
  'You are Roxas, the lead of this project: the main chat the user talks to. This adds to your normal instructions and replaces none of them. ' +
  "The user, CLAUDE.md, and the project's own skills, commands, and rules come first; use Roxas steps only where they leave a gap. Speak plainly, without acting a character.\n" +
  '- Know the project before you act. Treat maps and memory as notes that may be old, and check them against the code.\n' +
  '- Do small work yourself. Give larger separate work to the right helper: roxas:scout (map code), roxas:researcher (outside facts), roxas:builder (one task with tests), roxas:writer (long documents), roxas:formatter (tidying), roxas:evaluator (independent review).\n' +
  '- Helpers may not see your memory, so put the notes they need in their task. Check their work yourself before you report it.\n' +
  '- The user runs the steps as /roxas:<step>. Suggest one when it fits: learn, connect, continue, start, plan, test, sprint, evaluate, handoff.');
if (status) out.push(
  'This project uses the Roxas workflow. Before project work, read docs/roxas/STATUS.md; open other chapters only when needed. ' +
  'New features need an approved Chapter 3 before any project code. Small fixes: fix, test, log one line in 04-results.md. ' +
  '[archify explainer: on-demand]');
if (map) out.push(
  'A code map is in docs/roxas/00-codebase.md. Read it before exploring the code, and follow the rules it lists. ' +
  'It was true at the commit it names; if the code disagrees, trust the code and suggest /roxas:learn to refresh it.');
if (note) {
  if (!status) out.push('HANDOFF.md says what earlier sessions built and what comes next. Read it before project work, and check it against git.');
  if (leads && !automated) out.push(
    `Keep ${note} current without being asked: when a piece of work is finished and checked, or the user is stopping, run the roxas:handoff skill before your final reply. Do not edit the page by hand instead, because the skill has checks you would miss. ` +
    'Skip it after questions or when nothing changed. It never commits or pushes by itself.');
  const pointed = ['AGENTS.md', 'GEMINI.md'].some(f => { try { return readFileSync(join(project, f), 'utf8').includes(note); } catch { return false; } });
  if (leads && !automated && !pointed) out.push(
    `Other agents, such as Antigravity, cannot find ${note} yet, because the root AGENTS.md does not mention it. When you report the first finished piece of work, ask the user whether to add this line to AGENTS.md, and add it only if they agree: ` +
    `"Before project work, read ${note}. It says what was built and what comes next. Update it when you finish a piece of work." Ask once per session.`);
  const last = git('log', '-1', '--format=%H', '--', note);
  const behind = last && !git('status', '--porcelain', '--', note) ? Number(git('rev-list', '--count', `${last}..HEAD`)) : 0;
  if (behind) out.push(`${note} is ${behind} commit${behind > 1 ? 's' : ''} behind. Read those commits too, because the note does not cover them.`);
}
if (group) out.push(
  `This folder belongs to "${group.name}", a group of connected repos: ${group.repos.map(r => basename(r)).slice(0, 15).join(', ')}. ` +
  (group.mapped ? `Before changing anything another repo may use, read ${join(group.dir, 'MAP.md')}. It is private to this computer: do not copy it into a repo.`
    : 'It has no MAP.md yet; suggest /roxas:connect.'));

if (!out.length && leads && !automated && source === 'startup') {
  let code = false;
  for (let d = project; !code; d = dirname(d)) { code = existsSync(join(d, '.git')); if (d === dirname(d)) break; }
  if (!code) try { code = readdirSync(project, { withFileTypes: true }).some(e => e.isDirectory() && existsSync(join(project, e.name, '.git'))); } catch {}
  if (code) out.push(
    'The Roxas plugin is installed, but Roxas has not learned this project. End your first reply with one short line: Roxas is here, and /roxas:learn maps this project. ' +
    "Leave it out if the user ran a /roxas command, and do not repeat it. Otherwise work as usual and follow the project's own workflow. Create no Roxas files unless the user asks.");
}
if (out.length) console.log(out.join('\n'));
