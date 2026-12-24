import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, utimesSync, rmSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { toEvent } from '../hooks/event.mjs';
import { apply, modelName, newWorld, prune, roleOf } from '../world/state.js';
import { readProject } from '../world/project.mjs';
import { scan } from '../scripts/scan.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const tmp = t => { const d = mkdtempSync(join(tmpdir(), 'roxas-test-')); t.after(() => rmSync(d, { recursive: true, force: true, maxRetries: 5 })); return d; };

test('events leave out prompts, commands, contents and full paths', () => {
  const secret = 'TOPSECRET';
  for (const h of [
    { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: secret, description: secret } },
    { hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: `C:\\${secret}\\a.ts`, content: secret } },
    { hook_event_name: 'UserPromptSubmit', prompt: secret },
    { hook_event_name: 'SubagentStop', agent_id: 'x', last_assistant_message: secret },
    { hook_event_name: 'PreToolUse', tool_name: 'Agent', tool_input: { prompt: secret, description: 'ok', subagent_type: 'roxas:builder' } },
  ]) assert.ok(!JSON.stringify(toEvent({ session_id: 's', cwd: `/${secret}/proj`, ...h })).includes(secret), h.hook_event_name);
  assert.equal(toEvent({ session_id: 's', hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: { file_path: 'C:\\x\\a.ts' } }).d, 'a.ts');
});
test('an agent arrives with its task, works, finishes, and is removed', () => {
  const w = newWorld(), ev = (e, x) => apply(w, { t: 1000, s: 's', e, ...x });
  ev('PreToolUse', { tool: 'Agent', child: 'roxas:builder', d: 'Task 01' });
  assert.equal(ev('SubagentStart', { a: 'b', k: 'roxas:builder' }).kind, 'arrive');
  ev('PreToolUse', { a: 'b', k: 'roxas:builder', m: 'claude-sonnet-5-6', tool: 'Edit', d: 'a.ts' });
  const a = w.agents.get('b');
  assert.deepEqual([a.role, a.task, a.model, a.doing, a.calls], ['builder', 'Task 01', 'Sonnet 5.6', 'Writing a.ts', 1]);
  assert.equal(ev('SubagentStop', { a: 'b' }).kind, 'finish');
  assert.equal(ev('PreToolUse', { a: 'b', tool: 'Read' }), null, 'late events do not revive it');
  assert.equal(ev('SubagentStart', { a: 'b', k: 'roxas:builder' }).kind, 'arrive', 'a resumed agent returns');
  ev('SubagentStop', { a: 'b' });
  assert.deepEqual(prune(w, 60_000), ['b']);
});
test('tool events that beat SubagentStart, and helper agents, are handled', () => {
  const w = newWorld();
  apply(w, { t: 1, s: 's', a: 'x', k: 'Explore', e: 'PreToolUse', tool: 'Read' });
  assert.equal(apply(w, { t: 2, s: 's', a: 'x', k: 'Explore', e: 'SubagentStart' }), null);
  assert.equal(w.agents.get('x').role, 'guest');
  assert.equal(apply(w, { t: 3, s: 's', a: 'helper', e: 'SubagentStop' }), null);
  assert.equal(w.agents.size, 1);
});
test('names', () => {
  assert.equal(roleOf('roxas:evaluator'), 'evaluator'); assert.equal(roleOf('other:builder'), 'guest'); assert.equal(roleOf('roxas:orchestrator'), 'guest');
  assert.equal(modelName('claude-opus-5-6[1m]'), 'Opus 5.6'); assert.equal(modelName('claude-haiku-5-20260101'), 'Haiku 5'); assert.equal(modelName(undefined), '');
});
test('project progress comes from the shipped templates', t => {
  const d = tmp(t); mkdirSync(join(d, 'docs/roxas/tasks'), { recursive: true });
  writeFileSync(join(d, 'docs/roxas/STATUS.md'), readFileSync(join(root, 'templates/STATUS.md'), 'utf8').replace('<project>', 'Pondo').replace('[ ] Chapter 1', '[x] Chapter 1'));
  writeFileSync(join(d, 'docs/roxas/tasks/01-a.md'), readFileSync(join(root, 'templates/task.md')));
  const p = readProject(d);
  assert.equal(p.name, 'Pondo'); assert.deepEqual(p.chapters.map(c => c.done), [true, false, false, false, false]); assert.equal(p.tasks.todo, 1);
});
test('every skill and agent has a matching name, and referenced files exist', () => {
  for (const s of readdirSync(join(root, 'skills'))) {
    const md = readFileSync(join(root, 'skills', s, 'SKILL.md'), 'utf8');
    assert.match(md, new RegExp(`^name: ${s}$`, 'm')); assert.match(md, /^disable-model-invocation: true$/m);
    for (const m of md.matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([\w./-]+)/g)) assert.ok(existsSync(join(root, m[1])), m[1]);
    for (const m of md.matchAll(/`roxas:(\w+)`/g)) assert.ok(existsSync(join(root, 'agents', m[1] + '.md')), m[1]);
  }
});

test('scan reports facts, skips vendored code, and never prints environment values', t => {
  const d = tmp(t), git = (...a) => assert.equal(spawnSync('git', ['-C', d, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a]).status, 0);
  mkdirSync(join(d, 'src')); mkdirSync(join(d, 'vendor'));
  writeFileSync(join(d, 'src/ñ main.ts'), 'a\nb\n'); writeFileSync(join(d, 'vendor/x.js'), 'x'); writeFileSync(join(d, '.env.example'), 'API_KEY=hunter2\n');
  writeFileSync(join(d, 'package.json'), JSON.stringify({ scripts: { test: 'vitest' } }));
  git('init', '-q'); assert.match(scan(d), /Commit: none yet/);
  git('add', '.'); git('commit', '-qm', 'x');
  writeFileSync(join(d, '.env'), 'REAL=hunter3');
  const s = scan(d);
  assert.match(s, /1 code files/); assert.match(s, /API_KEY/); assert.match(s, /- test: vitest/); assert.match(s, /- src\/ñ main\.ts \(1\)/);
  assert.ok(!/hunter/.test(s));
  assert.throws(() => scan(tmpdir()), /Not a git/);
});
test('session start points only to what exists', t => {
  const d = tmp(t), run = () => spawnSync(process.execPath, [join(root, 'hooks/session-start.mjs')], { env: { ...process.env, CLAUDE_PROJECT_DIR: d }, encoding: 'utf8' }).stdout;
  assert.equal(run(), '');
  mkdirSync(join(d, 'docs/roxas'), { recursive: true }); writeFileSync(join(d, 'docs/roxas/00-codebase.md'), '');
  assert.match(run(), /code map/); assert.doesNotMatch(run(), /STATUS\.md/);
});

const hook = (home, input) => spawnSync(process.execPath, [join(root, 'hooks/record.mjs')], { input, env: { ...process.env, ROXAS_HOME: home }, encoding: 'utf8' });
const payload = JSON.stringify({ session_id: 's', hook_event_name: 'PreToolUse', tool_name: 'Read', tool_input: { file_path: 'a.ts' } });
test('the recorder is silent and records nothing while the world is closed', t => {
  const d = tmp(t);
  for (const stale of [false, true]) {
    if (stale) { writeFileSync(join(d, 'world.json'), '{}'); utimesSync(join(d, 'world.json'), 1, 1); }
    const r = hook(d, payload);
    assert.deepEqual([r.status, r.stdout, r.stderr], [0, '', '']); assert.ok(!existsSync(join(d, 'events.jsonl')));
  }
  writeFileSync(join(d, 'world.json'), '{}');
  assert.equal(hook(d, 'not json').status, 0);
});
test('a session opens the world only for a person in a Roxas project', async t => {
  const home = tmp(t), d = tmp(t), flag = join(home, 'world.json'), wait = ms => new Promise(ok => setTimeout(ok, ms));
  const base = { ...process.env, ROXAS_HOME: home, ROXAS_BROWSER: 'none', ROXAS_WORLD: '', CLAUDE_PROJECT_DIR: d, CLAUDE_CODE_ENTRYPOINT: 'cli', CLAUDE_CODE_REMOTE: '' };
  const start = (env = {}, input = '{"source":"startup"}') => {
    const r = spawnSync(process.execPath, [join(root, 'hooks/open-world.mjs')], { input, env: { ...base, ...env }, encoding: 'utf8' });
    assert.deepEqual([r.status, r.stdout, r.stderr], [0, '', '']);
  };
  start();
  mkdirSync(join(d, 'docs/roxas'), { recursive: true }); writeFileSync(join(d, 'docs/roxas/STATUS.md'), '');
  start({ ROXAS_WORLD: 'off' }); start({ CLAUDE_CODE_ENTRYPOINT: 'sdk-cli' }); start({ CLAUDE_CODE_REMOTE: 'true' }); start({}, '{"source":"compact"}'); start({}, 'not json');
  await wait(1000);
  assert.ok(!existsSync(flag));
  t.after(() => spawnSync(process.execPath, [join(root, 'world/server.mjs'), '--stop'], { env: base }));
  start();
  for (let i = 0; i < 50 && !existsSync(flag); i++) await wait(100);
  const before = readFileSync(flag, 'utf8'), { port } = JSON.parse(before);
  assert.equal(await (await fetch(`http://127.0.0.1:${port}/viewers`)).text(), '0');
  start(); await wait(1000);
  assert.equal(readFileSync(flag, 'utf8'), before, 'the open world is reused');
});
test('server: live events reach the page, other hosts are refused, stop cleans up', async t => {
  const d = tmp(t), env = { ...process.env, ROXAS_HOME: d };
  const child = spawn(process.execPath, [join(root, 'world/server.mjs'), '--project', d, '--port', '0'], { env });
  t.after(() => child.kill());
  const url = await new Promise((ok, no) => { child.stdout.on('data', b => { const m = /http:\S+/.exec(b); if (m) ok(m[0]); }); child.on('exit', () => no(new Error('exited'))); });
  for (const p of ['', 'app.js', 'state.js', 'demo.js', 'life.js', 'music.js', 'three.module.js', 'three.core.js', 'OrbitControls.js', 'project']) assert.equal((await fetch(url + p)).status, 200, p);
  assert.equal((await fetch(url + '../hooks/record.mjs')).status, 404);
  assert.equal((await fetch(url + 'stop', { method: 'POST' })).status, 405);
  const port = new URL(url).port;
  assert.equal(await new Promise(ok => http.get({ host: '127.0.0.1', port, path: '/', headers: { host: 'evil.example' } }, r => { r.resume(); ok(r.statusCode); })), 403);
  const ac = new AbortController(), res = await fetch(url + 'events', { signal: ac.signal });
  hook(d, payload);
  let got = ''; const dec = new TextDecoder();
  for await (const c of res.body) { got += dec.decode(c); if (got.includes('"a.ts"')) break; }
  ac.abort();
  assert.match(got, /"tool":"Read"/);
  const exited = new Promise(ok => child.on('exit', ok));
  spawnSync(process.execPath, [join(root, 'world/server.mjs'), '--stop'], { env });
  await exited;
  assert.ok(!existsSync(join(d, 'world.json')) && !existsSync(join(d, 'events.jsonl')));
});
