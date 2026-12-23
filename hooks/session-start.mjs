// In a project Roxas knows, tell the session where to look. Prints nothing elsewhere.
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const dir = join(process.env.CLAUDE_PROJECT_DIR || process.cwd(), 'docs', 'roxas');
const out = [];
if (existsSync(join(dir, 'STATUS.md'))) out.push(
  'This project uses the Roxas workflow. Before project work, read docs/roxas/STATUS.md; open other chapters only when needed. ' +
  'New features need an approved Chapter 3 before any project code. Small fixes: fix, test, log one line in 04-results.md. ' +
  'The user runs the steps as /roxas:<step>. [archify explainer: on-demand]');
if (existsSync(join(dir, '00-codebase.md'))) out.push(
  'A code map is in docs/roxas/00-codebase.md. Read it before exploring the code, and follow the rules it lists. ' +
  'It was true at the commit it names; if the code disagrees, trust the code and suggest /roxas:learn to refresh it.');
if (out.length) console.log(out.join('\n'));
