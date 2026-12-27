// Reads chapter and task progress from docs/roxas.
import { readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

/** Finds a project by folder name: one the world was opened for, or a folder beside it. */
export function findProject(name, known) {
  const own = known.find(d => basename(d) === name);
  if (own) return own;
  for (const parent of new Set(known.map(d => dirname(d)))) {
    try { if (readdirSync(parent, { withFileTypes: true }).some(e => e.isDirectory() && e.name === name)) return join(parent, name); } catch {}
  }
  return null;
}

const plain = s => s.replace(/\*\*|`/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim();
const clip = s => (s.length > 130 ? `${s.slice(0, 129).trimEnd()}…` : s);
/** The text under one heading of the notes. Template hints, such as <the next task>, do not count. */
const section = (md, title) => (md.replace(/\r/g, '').split(/^## /m).find(s => s.startsWith(`${title}\n`)) || '').slice(title.length).trim();
const real = s => s && !/^<.*>$/.test(s) && s !== 'The one exact thing to do next.';

export function readProject(dir) {
  const out = { name: basename(dir), chapters: [], tasks: { todo: 0, doing: 0, done: 0 }, phase: '', task: '', next: '', avoid: [] };
  const root = join(dir, 'docs', 'roxas');
  try {
    const md = readFileSync(join(root, 'STATUS.md'), 'utf8');
    out.name = md.match(/^# Status: (.+)$/m)?.[1].trim() || out.name;
    out.phase = md.match(/^Phase: (.+)$/m)?.[1].trim() || '';
    for (const m of md.matchAll(/^- \[([ xX])\] Chapter (\d): (.+)$/gm)) out.chapters.push({ n: +m[2], title: m[3].trim(), done: m[1] !== ' ' });
    const next = plain(section(md, 'Next step').split(/\n\s*\n/)[0]);
    if (real(next)) out.next = clip(next);
    out.avoid = [...section(md, 'Do not repeat').matchAll(/^- (.+)$/gm)].map(m => plain(m[1])).filter(real).slice(0, 3).map(clip);
  } catch {}
  try {
    for (const f of readdirSync(join(root, 'tasks')).filter(f => f.endsWith('.md'))) {
      const md = readFileSync(join(root, 'tasks', f), 'utf8'), s = md.match(/^Status:\s*(todo|doing|done)\b/m)?.[1];
      if (s) out.tasks[s]++;
      if (s === 'doing' && !out.task) out.task = md.match(/^# (.+)$/m)?.[1].trim() || '';
    }
  } catch {}
  return out;
}
