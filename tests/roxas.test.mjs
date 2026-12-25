import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scan } from '../scripts/scan.mjs';
import { ways } from '../scripts/ways.mjs';
import { where } from '../scripts/where.mjs';
import { groupFor, links, save } from '../scripts/connect.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const tmp = t => { const d = mkdtempSync(join(tmpdir(), 'roxas-test-')); t.after(() => rmSync(d, { recursive: true, force: true, maxRetries: 5 })); return d; };

test('every skill and agent has a matching name, and referenced files exist', () => {
  for (const s of readdirSync(join(root, 'skills'))) {
    const md = readFileSync(join(root, 'skills', s, 'SKILL.md'), 'utf8');
    assert.match(md, new RegExp(`^name: ${s}$`, 'm')); assert.equal(/^disable-model-invocation: true$/m.test(md), s !== 'handoff', 'only handoff may run without being typed');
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
const start = (d, env = {}, input = '{"source":"startup"}') => spawnSync(process.execPath, [join(root, 'hooks/session-start.mjs')], { input, env: { ...process.env, ROXAS_HOME: join(d, 'no-home'), CLAUDE_PROJECT_DIR: d, CLAUDE_CODE_ENTRYPOINT: 'cli', CLAUDE_CODE_REMOTE: '', ROXAS_LEAD: '', ...env }, encoding: 'utf8' }).stdout;
test('Roxas leads learned projects, and only offers to learn others', t => {
  const d = tmp(t);
  assert.equal(start(d), '', 'silent where there is no code project');
  mkdirSync(join(d, '.git'));
  assert.match(start(d), /has not learned this project/); assert.match(start(d), /Create no Roxas files/); assert.match(start(d), /Leave it out if the user ran a \/roxas command/);
  for (const [env, input] of [[{ ROXAS_LEAD: 'off' }], [{ CLAUDE_CODE_ENTRYPOINT: 'sdk-cli' }], [{}, '{"source":"compact"}'], [{}, 'not json']]) assert.equal(start(d, env, input), '');
  mkdirSync(join(d, 'docs/roxas'), { recursive: true }); writeFileSync(join(d, 'docs/roxas/00-codebase.md'), '');
  const learned = start(d);
  assert.match(learned, /You are Roxas/); assert.match(learned, /code map/); assert.doesNotMatch(learned, /STATUS\.md|has not learned/);
  assert.match(start(d, {}, '{"source":"compact"}'), /You are Roxas/, 'keeps the role after a summary');
  assert.doesNotMatch(start(d, { ROXAS_LEAD: 'off' }), /You are Roxas/); assert.match(start(d, { ROXAS_LEAD: 'off' }), /code map/);
  writeFileSync(join(d, 'docs/roxas/STATUS.md'), '');
  assert.match(start(d), /STATUS\.md/); assert.ok(start(d).length < 4000);
});
const run = (d, ...a) => { const r = spawnSync('git', ['-C', d, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return r.stdout; };
const repo = (base, name, files) => {
  const d = join(base, name); mkdirSync(d, { recursive: true }); run(d, 'init', '-q', '-b', 'main');
  for (const [f, body] of Object.entries(files)) { mkdirSync(join(d, f, '..'), { recursive: true }); writeFileSync(join(d, f), body); }
  run(d, 'add', '-f', '.'); run(d, 'commit', '-qm', 'first'); return d;
};
test('a session is told to keep the handoff page current, and when it is behind', t => {
  const d = repo(tmp(t), 'app', { 'a.js': '1', 'HANDOFF.md': 'notes' });
  assert.match(start(d), /HANDOFF\.md says/); assert.match(start(d), /run the roxas:handoff skill/);
  assert.doesNotMatch(start(d), /behind|approved Chapter 3|has not learned/);
  assert.doesNotMatch(start(d, { CLAUDE_CODE_ENTRYPOINT: 'sdk-cli' }), /roxas:handoff skill/, 'automated runs do not write notes');
  assert.match(start(d), /ask the user whether to add this line to AGENTS\.md/);
  assert.doesNotMatch(start(d, { CLAUDE_CODE_ENTRYPOINT: 'sdk-cli' }), /AGENTS\.md/);
  writeFileSync(join(d, 'AGENTS.md'), 'House rules'); assert.match(start(d), /ask the user whether to add/, 'an AGENTS.md without the pointer still needs it');
  writeFileSync(join(d, 'AGENTS.md'), 'House rules\nBefore project work, read HANDOFF.md.'); assert.doesNotMatch(start(d), /ask the user whether to add/);
  writeFileSync(join(d, 'a.js'), '2'); run(d, 'commit', '-qam', 'later');
  assert.match(start(d), /HANDOFF\.md is 1 commit behind/);
  writeFileSync(join(d, 'HANDOFF.md'), 'new notes'); assert.doesNotMatch(start(d), /behind/, 'an edited page is current');
  mkdirSync(join(d, 'docs/roxas'), { recursive: true }); writeFileSync(join(d, 'docs/roxas/STATUS.md'), '');
  assert.match(start(d), /Keep docs\/roxas\/STATUS\.md current/); assert.doesNotMatch(start(d), /HANDOFF\.md/); assert.ok(start(d).length < 4000);
});
test('ways lists the setup already in use, by name, without secrets', t => {
  const base = tmp(t), config = join(base, 'config');
  const d = repo(base, 'shop', {
    'CLAUDE.md': 'BODY-SECRET', 'src/CLAUDE.md': '', '.claude/rules/api.md': '', '.claude/commands/ship.md': '',
    '.claude/skills/review/SKILL.md': '---\nname: review\ndescription: Our review steps\n---\nBODY-SECRET',
    '.claude/settings.json': JSON.stringify({ env: { TOKEN: 'ENV-SECRET' }, hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'check --key CMD-SECRET' }] }] }, enabledPlugins: { 'team@acme': true, 'old@acme': false } }),
    '.mcp.json': JSON.stringify({ mcpServers: { tickets: { env: { KEY: 'MCP-SECRET' } } } }),
  });
  const memory = join(config, 'projects', d.replace(/[^a-zA-Z0-9]/g, '-').toUpperCase(), 'memory'); mkdirSync(memory, { recursive: true });
  writeFileSync(join(memory, 'MEMORY.md'), ''); writeFileSync(join(memory, 'release.md'), '---\nname: release\ndescription: Release on Tuesdays\n---\nBODY-SECRET');
  mkdirSync(join(config, 'skills/mine'), { recursive: true }); writeFileSync(join(config, 'skills/mine/SKILL.md'), '---\ndescription: >\n  My folded\n  text\n---\n');
  const s = ways(join(d, 'src'), config);
  for (const x of [/src\/CLAUDE\.md/, /rules\/api\.md/, /\/ship/, /review: Our review steps/, /mine: My folded text/, /PreToolUse \(Bash\)/, /team@acme/, /tickets/, /release\.md.*Release on Tuesdays/]) assert.match(s, x);
  assert.doesNotMatch(s, /SECRET|old@acme/);
  assert.match(ways(d, join(base, 'none')), /Memory: none found/);
});
test('where reports unfinished work and changes nothing', t => {
  const base = tmp(t), d = repo(base, 'shop', { 'a.txt': 'a' });
  run(d, 'switch', '-qc', 'feat/pay'); writeFileSync(join(d, 'b.txt'), 'b'); run(d, 'add', '.'); run(d, 'commit', '-qm', 'half of pay');
  writeFileSync(join(d, 'a.txt'), 'stash'); run(d, 'stash'); writeFileSync(join(d, 'a.txt'), 'changed'); writeFileSync(join(d, 'ñ.txt'), '');
  run(d, 'config', 'user.name', 'Sam');
  const before = run(d, 'status', '--porcelain'), s = where([d]);
  for (const x of [/Your git name: Sam/, /Branch: feat\/pay, no upstream/, /half of pay/, /Uncommitted: 2/, /ñ\.txt/, /Stashes: 1/]) assert.match(s, x);
  assert.equal(run(d, 'status', '--porcelain'), before);
  run(d, 'stash', 'drop', '-q'); run(d, 'checkout', '-q', '--', 'a.txt'); run(d, 'switch', '-q', 'main');
  assert.match(where([d]), /Unmerged branches: feat\/pay/);
  assert.match(where([join(base, 'gone')]), /not a git repository/i);
});
test('connected repos are linked by evidence, remembered privately, and announced', t => {
  const base = tmp(t), home = join(base, 'home');
  const api = repo(base, 'orders-api', { 'package.json': '{"name":"@acme/orders-client"}', 'x.js': '' });
  const web = repo(base, 'storefront', { 'package.json': '{"name":"app","dependencies":{"@acme/orders-client":"1"}}', 'compose.yml': 'image: orders-api' });
  const other = repo(base, 'blog', { 'i.js': 'app' });
  const l = links([api, web, other]);
  assert.match(l, /storefront -> orders-api: .*@acme\/orders-client.*package\.json/); assert.match(l, /compose\.yml/); assert.doesNotMatch(l, /blog ->/);
  const dir = save('My Shop!', [api, web], home);
  assert.equal(dir, join(home, 'groups', 'my-shop')); assert.equal(groupFor(join(web, 'src'), home).name, 'My Shop!'); assert.equal(groupFor(base, home).name, 'My Shop!');
  assert.equal(groupFor(other, home), null); assert.equal(groupFor(web + '-old', home), null);
  save('My Shop!', [other], home); assert.equal(groupFor(web, home).repos.length, 3, 'adding keeps the others');
  assert.throws(() => save('!!!', [api], home)); assert.throws(() => save('x', [join(base, 'gone')], home));
  const s = start(web, { ROXAS_HOME: home });
  assert.match(s, /My Shop!/); assert.match(s, /orders-api/); assert.match(s, /has no MAP\.md yet/);
  writeFileSync(join(dir, 'MAP.md'), ''); assert.match(start(web, { ROXAS_HOME: home }), /You are Roxas[\s\S]*MAP\.md/);
  assert.equal(run(web, 'status', '--porcelain'), '', 'nothing is written in the repos');
});
