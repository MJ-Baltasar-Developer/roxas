// Reads chapter and task progress from docs/roxas.
import { readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';

export function readProject(dir) {
  const out = { name: basename(dir), chapters: [], tasks: { todo: 0, doing: 0, done: 0 } };
  const root = join(dir, 'docs', 'roxas');
  try {
    const md = readFileSync(join(root, 'STATUS.md'), 'utf8');
    out.name = md.match(/^# Status: (.+)$/m)?.[1].trim() || out.name;
    for (const m of md.matchAll(/^- \[([ xX])\] Chapter (\d): (.+)$/gm)) out.chapters.push({ n: +m[2], title: m[3].trim(), done: m[1] !== ' ' });
  } catch {}
  try {
    for (const f of readdirSync(join(root, 'tasks')).filter(f => f.endsWith('.md'))) {
      const s = readFileSync(join(root, 'tasks', f), 'utf8').match(/^Status:\s*(todo|doing|done)\b/m)?.[1];
      if (s) out.tasks[s]++;
    }
  } catch {}
  return out;
}
