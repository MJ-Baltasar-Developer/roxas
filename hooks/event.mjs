// Turns a hook payload into the small record the world shows. No prompts, file contents, or commands.
import { basename } from 'node:path';

const clip = (s, n) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, n) : undefined);
const base = p => (typeof p === 'string' ? basename(p.replace(/\\/g, '/')) : undefined);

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
    tool: clip(h.tool_name, 80),
  };
  if (h.tool_name === 'Agent' || h.tool_name === 'Task') {
    const r = h.tool_response || {};
    ev.d = clip(input.description, 80);
    ev.child = clip(input.subagent_type, 80) || 'general-purpose';
    ev.childId = r.agentId || r.agent_id;
  } else if (h.tool_name === 'Skill') {
    ev.d = clip(input.skill, 80);
  } else {
    ev.d = clip(base(input.file_path || input.notebook_path), 80);
  }
  return JSON.parse(JSON.stringify(ev));
}
