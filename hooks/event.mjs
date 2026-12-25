// Turns a hook payload into the small record the world shows. No prompts, file contents, commands, or full paths.
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';

const clip = (s, n) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, n) : undefined);
const base = p => (typeof p === 'string' ? basename(p.replace(/\\/g, '/')) : undefined);

/** The name of the repo this step works in, which can differ from the folder the chat was opened in. */
function repoOf(h, input) {
  const shell = /^(Bash|PowerShell)$/.test(h.tool_name), files = /^(Read|Edit|Write|NotebookEdit|Grep|Glob)$/.test(h.tool_name);
  if (typeof h.cwd !== 'string' || !(shell || files)) return undefined;
  let p = input.file_path || input.notebook_path || input.path;
  if (shell) p = /(?:^|[;&|(\n])\s*(?:cd|pushd|Set-Location|git\s+-C)\s+(?:"([^"]+)"|'([^']+)'|([^\s;&|)]+))/i.exec(input.command || '')?.slice(1).find(Boolean);
  p = typeof p === 'string' ? p.replace(/^(~|\$HOME)(?=[\\/]|$)/, () => homedir()) : '.';
  if (process.platform === 'win32') p = p.replace(/^\/([a-z])(?=\/|$)/i, '$1:/'); // Git Bash paths
  for (let d = resolve(h.cwd, p); ; d = dirname(d)) {
    if (existsSync(join(d, '.git'))) return basename(d);
    if (d === dirname(d)) return undefined;
  }
}

export function toEvent(h, now = Date.now()) {
  if (!h || !h.session_id || !h.hook_event_name) return null;
  const input = h.tool_input || {};
  const ev = {
    t: now,
    e: h.hook_event_name,
    s: h.session_id,
    a: h.agent_id,
    k: h.agent_type || undefined,
    m: typeof h.model === 'string' ? clip(h.model, 60) : undefined,
    p: clip(base(h.cwd), 60),
    w: h.hook_event_name === 'PreToolUse' ? clip(repoOf(h, input), 60) : undefined,
    tool: clip(h.tool_name, 80),
  };
  if (h.tool_name === 'Agent' || h.tool_name === 'Task') {
    const r = h.tool_response || {};
    ev.d = clip(input.description, 80);
    ev.child = clip(input.subagent_type, 80) || 'general-purpose';
    ev.childId = r.agentId || r.agent_id;
  } else if (h.tool_name === 'Skill') {
    ev.d = clip(input.skill, 80);
  } else if (/^(Bash|PowerShell)$/.test(h.tool_name)) {
    ev.d = clip(input.description, 100); // the short label Claude writes for the step, never the command
  } else {
    ev.d = clip(base(input.file_path || input.notebook_path), 80);
  }
  return JSON.parse(JSON.stringify(ev));
}
