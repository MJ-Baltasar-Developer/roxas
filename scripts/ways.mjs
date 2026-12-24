// Lists the Claude Code setup already used in a project: names and descriptions only, never hook commands, settings values, or file bodies.
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const CONFIG = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude');
const list = d => { try { return readdirSync(d, { withFileTypes: true }); } catch { return []; } };
const json = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return {}; } };
const deep = (d, at = '') => list(join(d, at)).flatMap(e => (e.isDirectory() ? deep(d, `${at}${e.name}/`) : e.name.endsWith('.md') ? [at + e.name] : []));
function about(file) {
  let s; try { s = readFileSync(file, 'utf8'); } catch { return ''; }
  const head = /^---\r?\n([\s\S]*?)\r?\n---/.exec(s)?.[1] || '';
  const m = /^description:[ \t]*(.*(?:\r?\n[ \t]+.*)*)/m.exec(head);
  return m ? m[1].replace(/^[>|][+-]?\s*/, '').replace(/\s+/g, ' ').replace(/^["']|["']$/g, '').trim().slice(0, 160) : '';
}
const line = (name, text) => `- ${name}${text ? `: ${text}` : ''}`;

export function ways(start, config = CONFIG) {
  const git = (...a) => { try { return execFileSync('git', ['-C', start, '-c', 'core.quotepath=false', ...a], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
  const top = git('rev-parse', '--show-toplevel'), root = resolve(top || start);
  const common = top && git('rev-parse', '--path-format=absolute', '--git-common-dir');
  const out = [`# Existing ways of working: ${basename(root)}`];
  const section = (title, rows, none) => { if (rows.length) out.push(`\n## ${title}`, ...rows.slice(0, 60), ...(rows.length > 60 ? [`- and ${rows.length - 60} more`] : [])); else if (none) out.push(`\n${title}: ${none}`); };

  const guides = [join(config, 'CLAUDE.md'), ...deep(join(config, 'rules')).map(f => join(config, 'rules', f))];
  for (let d = dirname(root); ; d = dirname(d)) { guides.push(join(d, 'CLAUDE.md'), join(d, 'CLAUDE.local.md')); if (d === dirname(d)) break; }
  guides.push(join(root, 'CLAUDE.md'), join(root, 'CLAUDE.local.md'), join(root, '.claude', 'CLAUDE.md'), join(root, 'AGENTS.md'), ...deep(join(root, '.claude', 'rules')).map(f => join(root, '.claude', 'rules', f)));
  for (const f of git('-C', root, 'ls-files', '*CLAUDE.md', '*AGENTS.md').split('\n').filter(Boolean)) guides.push(join(root, f));
  section('Instructions', [...new Set(guides)].filter(existsSync).map(f => line(f.replace(/\\/g, '/'))), 'none found');

  for (const [who, base] of [['project', join(root, '.claude')], ['personal', config]]) {
    section(`Skills (${who})`, list(join(base, 'skills')).filter(e => existsSync(join(base, 'skills', e.name, 'SKILL.md'))).map(e => line(e.name, about(join(base, 'skills', e.name, 'SKILL.md')))));
    section(`Commands (${who})`, deep(join(base, 'commands')).map(f => line('/' + f.slice(0, -3).replace(/\//g, ':'), about(join(base, 'commands', f)))));
    section(`Agents (${who})`, deep(join(base, 'agents')).map(f => line(f.slice(0, -3), about(join(base, 'agents', f)))));
  }
  const settings = [['personal', join(config, 'settings.json')], ['project', join(root, '.claude', 'settings.json')], ['project, local', join(root, '.claude', 'settings.local.json')]].map(([who, f]) => [who, json(f)]);
  section('Hooks', settings.flatMap(([who, s]) => Object.entries(s.hooks || {}).flatMap(([event, groups]) => (Array.isArray(groups) ? groups : []).map(g => line(`${event}${g.matcher ? ` (${g.matcher})` : ''}, ${who}`)))));
  const plugins = Object.assign({}, ...settings.map(([, s]) => s.enabledPlugins || {}));
  section('Plugins', Object.keys(plugins).filter(p => plugins[p]).map(p => line(p)));
  section('MCP servers (project)', Object.keys(json(join(root, '.mcp.json')).mcpServers || {}).map(n => line(n)));

  // Claude Code names the memory folder after the project path. The exact rule is not documented, so look for it instead of assuming.
  const code = p => resolve(p).replace(/[^a-zA-Z0-9]/g, '-').toLowerCase(), wanted = new Set([start, root, common && dirname(common)].filter(Boolean).map(code));
  const set = settings.map(([, s]) => s.autoMemoryDirectory).filter(x => typeof x === 'string').pop();
  const dirs = set ? [set.replace(/^~(?=[\\/])/, homedir())] : list(join(config, 'projects')).filter(e => wanted.has(e.name.toLowerCase())).map(e => join(config, 'projects', e.name, 'memory'));
  const notes = dirs.flatMap(d => deep(d).filter(f => f !== 'MEMORY.md').map(f => line(`${join(d, f).replace(/\\/g, '/')} (${statSync(join(d, f)).mtime.toISOString().slice(0, 10)})`, about(join(d, f)))));
  section('Memory', notes, 'none found on this computer for this project');
  return out.join('\n');
}
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) console.log(ways(resolve(process.argv[2] || '.')));
