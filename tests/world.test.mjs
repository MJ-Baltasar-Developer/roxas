import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, utimesSync, rmSync, cpSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import http from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { toEvent } from '../hooks/event.mjs';
import { PLACES, ROLES, STAGES, apply, asleep, current, describe, fileKind, modelName, newWorld, prune, roleOf, stageOf, whoIsAt } from '../world/state.js';
import { TRACKS, compose, playlist } from '../world/song.js';
import { findProject, readProject } from '../world/project.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const tmp = t => { const d = mkdtempSync(join(tmpdir(), 'roxas-test-')); t.after(() => rmSync(d, { recursive: true, force: true, maxRetries: 5 })); return d; };

test('events leave out prompts, commands, contents and full paths', () => {
  const secret = 'TOPSECRET';
  for (const h of [
    { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: secret, description: 'Run the tests' } },
    { hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: `C:\\${secret}\\a.ts`, content: secret } },
    { hook_event_name: 'UserPromptSubmit', prompt: secret },
    { hook_event_name: 'SubagentStop', agent_id: 'x', last_assistant_message: secret },
    { hook_event_name: 'PreToolUse', tool_name: 'Agent', tool_input: { prompt: secret, description: 'ok', subagent_type: 'roxas:builder' } },
  ]) assert.ok(!JSON.stringify(toEvent({ session_id: 's', cwd: `/${secret}/proj`, ...h })).includes(secret), h.hook_event_name);
  assert.equal(toEvent({ session_id: 's', hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: { file_path: 'C:\\x\\a.ts' } }).d, 'a.ts');
});
test('the project shown follows the work into another repo, by name only', t => {
  const d = tmp(t), home = join(d, 'home'), other = join(d, 'other'), git = p => p.replace(/\\/g, '/').replace(/^([A-Za-z]):/, (_, c) => `/${c.toLowerCase()}`);
  for (const p of [home, other]) mkdirSync(join(p, '.git'), { recursive: true });
  mkdirSync(join(other, 'src'));
  const at = (tool_name, tool_input) => toEvent({ session_id: 's', hook_event_name: 'PreToolUse', cwd: home, tool_name, tool_input });
  assert.equal(at('Edit', { file_path: join(other, 'src/new.ts') }).w, 'other');
  assert.equal(at('Bash', { command: `cd ${git(join(other, 'src'))} && npm test` }).w, 'other');
  assert.equal(at('PowerShell', { command: `Set-Location "${other}"; npm test` }).w, 'other');
  assert.equal(at('Bash', { command: 'npm test' }).w, 'home');
  assert.equal(at('Read', { file_path: join(d, 'loose.txt') }).w, undefined, 'files outside a repo change nothing');
  assert.equal(at('WebSearch', { query: 'x' }).w, undefined);
  assert.ok(!JSON.stringify(at('Bash', { command: `cd ${other}`, description: 'Look' })).includes('npm') && !JSON.stringify(at('Edit', { file_path: join(other, 'a.ts') })).includes('roxas-test-'));
  assert.equal(findProject('other', [home]), other); assert.equal(findProject('..', [home]), null); assert.equal(findProject('missing', [home]), null);
});
test('the top of the panel says which project and what is happening', () => {
  const w = newWorld(), ev = (e, x) => apply(w, { t: 1000, s: 's', e, p: 'home', ...x });
  assert.deepEqual(current(w), { project: '', doing: 'Waiting for you', detail: '', last: '', stage: '' });
  ev('UserPromptSubmit'); assert.deepEqual(current(w), { project: 'home', doing: 'Thinking', detail: '', last: '', stage: '' });
  ev('PreToolUse', { tool: 'Bash', d: 'Run the tests', w: 'other' }); assert.deepEqual(current(w), { project: 'other', doing: 'Run the tests', detail: '', last: '', stage: 'check' });
  ev('SubagentStart', { a: 'b', k: 'roxas:builder' }); ev('PreToolUse', { a: 'b', tool: 'Edit', d: 'a.ts', w: 'third' });
  assert.equal(current(w).project, 'other', 'a helper does not move the main chat');
  ev('Stop'); assert.deepEqual(current(w), { project: 'other', doing: 'Waiting for a helper: Changing the code', detail: '', last: 'Run the tests', stage: 'build' });
  ev('SubagentStop', { a: 'b' }); assert.deepEqual(current(w), { project: 'other', doing: 'Waiting for you', detail: '', last: 'Run the tests', stage: '' });
  ev('UserPromptSubmit', { s: 'two', p: 'shop', t: 2000 }); assert.equal(current(w).project, 'shop', 'the busy chat is shown');
});
test('an agent arrives with its task, works, finishes, and is removed', () => {
  const w = newWorld(), ev = (e, x) => apply(w, { t: 1000, s: 's', e, ...x });
  ev('PreToolUse', { tool: 'Agent', child: 'roxas:builder', d: 'Task 01' });
  assert.equal(ev('SubagentStart', { a: 'b', k: 'roxas:builder' }).kind, 'arrive');
  ev('PreToolUse', { a: 'b', k: 'roxas:builder', m: 'claude-sonnet-5-6', tool: 'Edit', d: 'a.ts' });
  const a = w.agents.get('b');
  assert.deepEqual([a.role, a.task, a.model, a.doing, a.detail, a.calls], ['builder', 'Task 01', 'Sonnet 5.6', 'Changing the code', 'a.ts', 1]);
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
  assert.deepEqual([...w.agents.keys()], ['lead', 'x']);
});
test('the notes shown are the next step and what not to try again, in plain text', t => {
  const d = tmp(t); mkdirSync(join(d, 'docs/roxas'), { recursive: true });
  writeFileSync(join(d, 'docs/roxas/STATUS.md'), '# Status: Shop\r\n\r\n## Do not repeat\r\nWhat was tried.\r\n- **Pop-ups:** people left. See `a.js`.\r\n- b\r\n- c\r\n- d\r\n\r\n## Next step\r\nAdd [codes](x.md).\r\n\r\nMore.\r\n\r\n## Later\r\n- not this\r\n');
  const p = readProject(d); assert.deepEqual([p.next, p.avoid], ['Add codes.', ['Pop-ups: people left. See a.js.', 'b', 'c']]);
  writeFileSync(join(d, 'docs/roxas/STATUS.md'), `## Next step\n${'long '.repeat(90)}`); assert.ok(readProject(d).next.length <= 130);
});
test('steps are told in everyday words, with the file name kept apart', () => {
  for (const [f, words] of [['STATUS.md', 'the project notes'], ['03-methodology.md', 'the plan'], ['price.test.js', 'a test'], ['checkout.html', 'a screen'], ['total.js', 'the code'], ['README.md', 'a document'], ['Makefile', 'a file'], [undefined, 'a file']]) assert.equal(fileKind(f), words, f);
  assert.equal(describe('Read', 'total.js'), 'Reading the code'); assert.equal(describe('Grep'), 'Searching the project'); assert.equal(describe('Bash', 'Run the tests'), 'Run the tests'); assert.equal(describe('Bash'), 'Running a command');
  assert.equal(describe('Agent', 'Task 01', 'roxas:builder'), 'Asking the builder: Task 01'); assert.equal(describe('Agent', 'Look', 'Explore'), 'Asking a helper: Look'); assert.equal(describe('mcp__x__make_page'), 'Using make page');
});
test('the stage follows what is really happening, and stays put when a step does not say', () => {
  assert.deepEqual(STAGES.map(s => s.key), ['understand', 'plan', 'build', 'check', 'remember']); for (const s of STAGES) assert.ok(PLACES[s.place] && s.about.length > 40, s.key);
  for (const [args, stage] of [[['builder', 'Read', 'a.js'], 'build'], [['evaluator', 'Bash'], 'check'], [['orchestrator', 'Skill', 'roxas:plan'], 'plan'], [['orchestrator', 'Skill', 'other:plan'], ''], [['orchestrator', 'Edit', 'STATUS.md'], 'remember'],
    [['orchestrator', 'Write', '03-methodology.md'], 'plan'], [['orchestrator', 'Edit', 'a.js'], 'build'], [['orchestrator', 'Bash', 'Run the tests'], 'check'], [['orchestrator', 'Bash', 'Show the latest entry'], ''], [['guest', 'Grep'], 'understand']]) assert.equal(stageOf(...args), stage, args.join(' '));
  const w = newWorld(), ev = (e, x) => apply(w, { t: 1000, s: 's', e, ...x });
  ev('PreToolUse', { tool: 'Edit', d: 'a.js' }); ev('PreToolUse', { tool: 'Bash', d: 'List files' }); assert.equal(current(w).stage, 'build');
  ev('PreToolUse', { tool: 'Agent', child: 'roxas:evaluator', d: 'Review' }); ev('SubagentStart', { a: 'e', k: 'roxas:evaluator' }); assert.equal(current(w).doing, 'Asking the evaluator: Review');
  ev('PreToolUse', { a: 'e', k: 'roxas:evaluator', tool: 'Read', d: 'a.js' }); const c = current(w); assert.deepEqual([c.doing, c.detail, c.last, c.stage], ['Evaluator: Reading the code', 'a.js', 'Asking the evaluator: Review', 'check']);
  ev('SubagentStop', { a: 'e' }); ev('Stop'); assert.equal(current(w).stage, '', 'no stage while it is your turn');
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
  assert.deepEqual([p.next, p.avoid], ['', []], 'template hints are not shown as notes');
});
test('Roxas stands in the world before anyone works, and becomes the first chat', () => {
  const w = newWorld(), lead = w.agents.get('lead');
  assert.deepEqual([w.agents.size, lead.role, lead.state], [1, 'orchestrator', 'idle']);
  apply(w, { t: 1000, s: 'one', e: 'UserPromptSubmit', m: 'claude-opus-5-6', p: 'shop' });
  assert.deepEqual([w.agents.size, lead.state, lead.model, lead.project], [1, 'working', 'Opus 5.6', 'shop']);
  apply(w, { t: 2000, s: 'two', e: 'UserPromptSubmit' });
  assert.ok(w.agents.has('main:two'));
  assert.deepEqual(prune(w, 9 * 3_600_000), ['main:two']);
  assert.deepEqual([w.agents.size, w.agents.get('lead').state, w.agents.get('lead').project], [1, 'idle', '']);
  apply(w, { t: 9.1 * 3_600_000, s: 'three', e: 'UserPromptSubmit' });
  assert.equal(w.agents.size, 1, 'a later chat takes the same place');
});

const hook = (home, input) => spawnSync(process.execPath, [join(root, 'hooks/record.mjs')], { input, env: { ...process.env, ROXAS_HOME: home }, encoding: 'utf8' });
const payload = JSON.stringify({ session_id: 's', hook_event_name: 'PreToolUse', tool_name: 'Read', tool_input: { file_path: 'a.ts' } });
test('the lead falls asleep after ten quiet minutes, and wakes for a message', () => {
  const w = newWorld(0), min = 60_000, ev = (t, e) => apply(w, { t, s: 's', e }), sleeps = t => asleep(w.agents.get('lead'), t);
  assert.ok(!sleeps(9 * min)); assert.ok(sleeps(11 * min));
  ev(12 * min, 'UserPromptSubmit'); assert.ok(!sleeps(60 * min), 'never while working');
  ev(61 * min, 'Stop'); assert.ok(!sleeps(70 * min)); assert.ok(sleeps(72 * min));
});
test('a closed chat leaves with its helpers, and late events do not bring it back', () => {
  const w = newWorld(0), ev = (s, e, x) => apply(w, { t: 1000, s, e, ...x });
  ev('one', 'UserPromptSubmit'); ev('two', 'UserPromptSubmit'); ev('two', 'SubagentStart', { a: 'h', k: 'roxas:builder' }); ev('one', 'SubagentStart', { a: 'k', k: 'roxas:scout' });
  assert.deepEqual(ev('two', 'SessionEnd'), { kind: 'close', ids: ['main:two', 'h'] });
  assert.equal(ev('two', 'PreToolUse', { tool: 'Read' }), null); assert.equal(ev('two', 'PreToolUse', { a: 'h', tool: 'Read' }), null);
  assert.deepEqual(prune(w, 20_000), ['main:two', 'h']); assert.ok(w.agents.has('k') && !asleep(w.agents.get('lead'), 1000));
  ev('two', 'UserPromptSubmit'); assert.equal(w.agents.get('main:two').state, 'working', 'reopening brings it back');
  ev('one', 'SessionEnd'); assert.ok(asleep(w.agents.get('lead'), Date.now()));
  assert.equal(ev('one', 'Stop'), null); assert.equal(w.agents.get('lead').session, '');
  ev('three', 'UserPromptSubmit'); assert.equal(w.agents.get('lead').session, 'three', 'the next chat wakes him');
  const { hooks } = JSON.parse(readFileSync(join(root, 'hooks/hooks.json'), 'utf8')); assert.ok(!hooks.SessionEnd[0].hooks[0].async, 'must finish before the chat is gone');
});
test('every role has a described place, and each place knows who is there', () => {
  for (const role of Object.keys(ROLES)) assert.ok(role === 'scout' || PLACES[role].about.length > 40, role);
  const w = newWorld(0), ev = (e, x) => apply(w, { t: 1000, s: 's', e, ...x }), at = k => whoIsAt(w, k).map(a => a.id);
  assert.deepEqual([at('rest'), at('orchestrator')], [['lead'], []]);
  ev('UserPromptSubmit'); ev('SubagentStart', { a: 'b', k: 'roxas:builder' }); ev('SubagentStart', { a: 'c', k: 'roxas:scout' }); ev('SubagentStart', { a: 'd', k: 'Explore' });
  assert.deepEqual([at('rest'), at('orchestrator'), at('builder'), at('guest')], [[], ['lead'], ['b'], ['c', 'd']]);
  ev('SubagentStop', { a: 'b' }); assert.deepEqual(at('builder'), []);
});
test('every piece stays in key, fits its bars, and is new each time', () => {
  for (const track of TRACKS) {
    const versions = new Set();
    for (let i = 0; i < 40; i++) {
      const p = compose(track), scale = new Set(track.scale.map(s => (track.key + s) % 12));
      const minutes = p.bars.length * p.beats * p.beat / 60; assert.ok(minutes > 1.5 && minutes < 5, `${track.title}: ${minutes}`);
      for (const b of p.bars) {
        for (const n of [b.bass, ...b.chord]) assert.ok(scale.has(n % 12));
        assert.equal(b.chord.length, 4);
        for (const [at, n, len] of b.melody) { assert.ok(scale.has(n % 12) && n > 59 && n < 90, `${track.title} ${n}`); assert.ok(len > 0 && at + len <= p.beats, track.title); }
      }
      assert.ok(p.bars.some(b => b.melody.length) && p.bars.at(-1).last);
      versions.add(JSON.stringify(p.bars));
    }
    assert.equal(versions.size, 40, track.title);
  }
});
test('the playlist plays everything before it shuffles, and never repeats a piece at once', () => {
  const next = playlist(), order = Array.from({ length: TRACKS.length * 20 }, () => next().title);
  for (let i = 0; i < order.length; i += TRACKS.length) assert.equal(new Set(order.slice(i, i + TRACKS.length)).size, TRACKS.length);
  order.forEach((t, i) => assert.notEqual(t, order[i - 1]));
});
test('helpers look different from each other, and each keeps its own look', async () => {
  const three = pathToFileURL(join(root, 'world/vendor/three.module.js')).href, src = readFileSync(join(root, 'world/people.js'), 'utf8').replace("from 'three'", `from '${three}'`);
  const { LOOKS, createPerson, pickLook } = await import('data:text/javascript,' + encodeURIComponent(src));
  const ids = Array.from({ length: 200 }, (_, i) => `agent-${i}`), looks = ids.map(pickLook);
  assert.equal(new Set(looks.map(l => JSON.stringify(l))).size, 200); assert.deepEqual(pickLook('agent-7'), looks[7]);
  for (const k of Object.keys(LOOKS)) assert.equal(new Set(looks.map(l => l[k])).size, LOOKS[k].length, k);
  const roles = ['builder', 'researcher', 'writer', 'formatter', 'evaluator', 'scout', 'guest', 'orchestrator'];
  ids.forEach((id, i) => { const p = createPerson(id, roles[i % 8], 0xff8a4c); p.paint(1, 0); p.stride(1, true, false); assert.equal(p.arms.length, 2); });
});
test('the lead changes look between waiting and working', async () => {
  const three = pathToFileURL(join(root, 'world/vendor/three.module.js')).href, src = readFileSync(join(root, 'world/lead.js'), 'utf8').replace("from 'three'", `from '${three}'`);
  const { createLead } = await import('data:text/javascript,' + encodeURIComponent(src));
  const lead = createLead(), shown = () => { let n = ''; lead.g.traverse(o => { n += o.visible ? 1 : 0; }); return n; };
  const rest = shown();
  assert.equal(lead.wear(false, true), false); assert.equal(shown(), rest, 'no lantern while waiting');
  assert.equal(lead.wear(true, false), true); const work = shown(); assert.notEqual(work, rest);
  assert.equal(lead.wear(true, true), false); assert.notEqual(shown(), work, 'helpers bring the lantern');
  assert.equal(lead.wear(false, false), true); assert.equal(shown(), rest);
  lead.move(1, false, false, true); const awake = shown(); lead.move(1, false, false, true, true); assert.notEqual(shown(), awake, 'a different picture while asleep'); lead.move(1, false, false, true); assert.equal(shown(), awake); assert.equal(lead.arms.length, 2);
});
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
  let base; // clean-up runs in this order, so the world is stopped before its folder is removed
  t.after(() => spawnSync(process.execPath, [join(root, 'world/server.mjs'), '--stop'], { env: base }));
  const home = tmp(t), d = tmp(t), flag = join(home, 'world.json'), wait = ms => new Promise(ok => setTimeout(ok, ms));
  base = { ...process.env, ROXAS_HOME: home, ROXAS_BROWSER: 'none', ROXAS_WORLD: '', CLAUDE_PROJECT_DIR: d, CLAUDE_CODE_ENTRYPOINT: 'cli', CLAUDE_CODE_REMOTE: '' };
  const start = (env = {}, input = '{"source":"startup"}') => {
    const r = spawnSync(process.execPath, [join(root, 'hooks/open-world.mjs')], { input, env: { ...base, ...env }, encoding: 'utf8' });
    assert.deepEqual([r.status, r.stdout, r.stderr], [0, '', '']);
  };
  start();
  mkdirSync(join(d, 'docs/roxas'), { recursive: true }); writeFileSync(join(d, 'docs/roxas/00-codebase.md'), '');
  start({ ROXAS_WORLD: 'off' }); start({ CLAUDE_CODE_ENTRYPOINT: 'sdk-cli' }); start({ CLAUDE_CODE_REMOTE: 'true' }); start({}, '{"source":"compact"}'); start({}, 'not json');
  await wait(1000);
  assert.ok(!existsSync(flag));
  start();
  for (let i = 0; i < 50 && !existsSync(flag); i++) await wait(100);
  const before = readFileSync(flag, 'utf8'), { port } = JSON.parse(before);
  assert.equal(await (await fetch(`http://127.0.0.1:${port}/viewers`)).text(), '0');
  // Started directly, so the test waits until it is finished. Through the hook it could outlive the clean-up.
  const again = spawnSync(process.execPath, [join(root, 'world/server.mjs'), '--project', d, '--auto'], { env: base, encoding: 'utf8', timeout: 20_000 });
  assert.equal(again.status, 0); assert.match(again.stdout, /already open/);
  assert.equal(readFileSync(flag, 'utf8'), before, 'the open world is reused');
});
test('a world left open by an older version is replaced, and a newer one is kept', async t => {
  let env;
  t.after(() => spawnSync(process.execPath, [join(root, 'world/server.mjs'), '--stop'], { env }));
  const home = tmp(t), d = tmp(t), copy = tmp(t), flag = join(home, 'world.json');
  env = { ...process.env, ROXAS_HOME: home, ROXAS_BROWSER: 'none' };
  const a = join(d, 'one'), b = join(d, 'two');
  for (const p of [a, b]) { mkdirSync(join(p, 'docs/roxas'), { recursive: true }); writeFileSync(join(p, 'docs/roxas/STATUS.md'), `# Status: ${p === a ? 'First' : 'Second'}\n`); }
  cpSync(join(root, 'world'), join(copy, 'world'), { recursive: true }); mkdirSync(join(copy, '.claude-plugin'));
  const open = (dir, project, v) => {
    if (v) writeFileSync(join(copy, '.claude-plugin/plugin.json'), JSON.stringify({ version: v }));
    const child = spawn(process.execPath, [join(dir, 'world/server.mjs'), '--project', project, '--auto', ...(v ? ['--port', '0'] : [])], { env });
    t.after(() => child.kill());
    return new Promise((ok, no) => { child.stdout.on('data', s => ok({ child, out: String(s) })); child.on('error', no); child.on('exit', () => no(new Error('exited'))); });
  };
  const read = () => JSON.parse(readFileSync(flag, 'utf8'));
  const first = await open(copy, a, '0.9.0'), before = read(), gone = new Promise(ok => first.child.on('exit', ok));
  hook(home, payload); const recorded = readFileSync(join(home, 'events.jsonl'), 'utf8'); assert.ok(recorded);
  const second = await open(root, b); await gone;
  const after = read(); assert.notEqual(after.id, before.id); assert.equal(after.port, before.port, 'an open page can reconnect');
  assert.equal(readFileSync(join(home, 'events.jsonl'), 'utf8'), recorded, 'what was recorded is kept');
  for (const [n, title] of [['one', 'First'], ['two', 'Second']]) assert.equal((await (await fetch(`http://127.0.0.1:${after.port}/project?name=${n}`)).json()).name, title);
  const ended = new Promise(ok => second.child.on('exit', ok)); spawnSync(process.execPath, [join(root, 'world/server.mjs'), '--stop'], { env }); await ended;
  await open(copy, a, '99.0.0'); const newer = read();
  assert.match((await open(root, b)).out, /already open/); assert.equal(read().id, newer.id, 'a newer world is not replaced');
});
test('server: live events reach the page, other hosts are refused, stop cleans up', async t => {
  const d = tmp(t), env = { ...process.env, ROXAS_HOME: d };
  const child = spawn(process.execPath, [join(root, 'world/server.mjs'), '--project', d, '--port', '0'], { env });
  t.after(() => child.kill());
  const url = await new Promise((ok, no) => { child.stdout.on('data', b => { const m = /http:\S+/.exec(b); if (m) ok(m[0]); }); child.on('exit', () => no(new Error('exited'))); });
  for (const p of ['', 'app.js', 'state.js', 'demo.js', 'life.js', 'lead.js', 'people.js', 'song.js', 'music.js', 'three.module.js', 'three.core.js', 'OrbitControls.js', 'project']) assert.equal((await fetch(url + p)).status, 200, p);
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
