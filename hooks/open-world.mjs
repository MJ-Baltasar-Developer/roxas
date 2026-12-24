// Opens the 3D world when a person starts a session in a Roxas project. Prints nothing, and never disturbs the session.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

try {
  const env = process.env;
  const project = env.CLAUDE_PROJECT_DIR || process.cwd();
  const { source } = JSON.parse(readFileSync(0, 'utf8'));
  const automated = env.CLAUDE_CODE_REMOTE === 'true' || env.CLAUDE_CODE_ENTRYPOINT === 'sdk-cli'; // cloud, or claude -p
  if (['startup', 'resume'].includes(source) && !automated && env.ROXAS_WORLD !== 'off' && ['STATUS.md', '00-codebase.md'].some(f => existsSync(join(project, 'docs', 'roxas', f)))) {
    const server = fileURLToPath(new URL('../world/server.mjs', import.meta.url));
    // Its own process, so that it outlives this hook. Not started in the project, which would lock that folder on Windows.
    spawn(process.execPath, [server, '--project', project, '--auto'], { cwd: homedir(), detached: true, windowsHide: true, stdio: 'ignore' })
      .on('error', () => {}).unref();
  }
} catch {}
