// Local viewer for the 3D world. Listens on 127.0.0.1 only and never changes the project.
import http from 'node:http';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { closeSync, mkdirSync, openSync, readFileSync, readSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOME, FLAG, EVENTS } from './paths.mjs';
import { findProject, readProject } from './project.mjs';

const args = process.argv.slice(2);
const has = n => args.includes(n);
const opt = n => { const i = args.indexOf(n); return i < 0 ? undefined : args[i + 1]; };
const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(opt('--project') || '.');
const IDLE_MS = 30 * 60_000;

function openBrowser(url) {
  if (process.env.ROXAS_BROWSER === 'none') return;
  const [c, a] = process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]]
    : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  spawn(c, a, { detached: true, stdio: 'ignore' }).on('error', () => {}).unref();
}
async function running() {
  try {
    const f = JSON.parse(readFileSync(FLAG, 'utf8'));
    const r = await fetch(`http://127.0.0.1:${f.port}/id`, { signal: AbortSignal.timeout(1000) });
    return (await r.text()) === f.id ? f : null;
  } catch { return null; }
}
const suffix = has('--demo') ? '?demo=1' : '';

const old = await running();
if (has('--stop')) {
  if (old) { await fetch(`http://127.0.0.1:${old.port}/stop`, { method: 'POST', headers: { 'x-roxas-id': old.id } }).catch(() => {}); console.log('World closed.'); }
  else console.log('The world is not open.');
  process.exit(0);
}
if (old) { // one world for every project: it follows the work
  await fetch(`http://127.0.0.1:${old.port}/add`, { method: 'POST', headers: { 'x-roxas-id': old.id }, body: project }).catch(() => {});
  const url = `http://127.0.0.1:${old.port}/${suffix}`;
  console.log(`Roxas world is already open: ${url}`);
  // --auto, from the session hook, opens a page only if none is open.
  const viewers = has('--auto') ? await fetch(`http://127.0.0.1:${old.port}/viewers`).then(r => r.text()).catch(() => '') : '';
  if (has('--open') || viewers === '0') openBrowser(url);
  process.exit(0);
}

const id = createHash('sha256').update(`${process.pid}-${Date.now()}-${Math.random()}`).digest('hex');
const index = readFileSync(join(here, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const map = index.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1];
const csp = `default-src 'none'; script-src 'self' 'sha256-${createHash('sha256').update(map).digest('base64')}'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'`;
const files = { '/app.js': 'app.js', '/state.js': 'state.js', '/demo.js': 'demo.js', '/life.js': 'life.js', '/lead.js': 'lead.js', '/people.js': 'people.js', '/song.js': 'song.js', '/music.js': 'music.js', '/three.module.js': 'vendor/three.module.js', '/three.core.js': 'vendor/three.core.js', '/OrbitControls.js': 'vendor/OrbitControls.js' };

const clients = new Set(), known = [project];
let recent = [], offset = 0, tail = '', lastSeen = Date.now();
mkdirSync(HOME, { recursive: true });
writeFileSync(EVENTS, '');

function poll() {
  let fd;
  try {
    const size = statSync(EVENTS).size;
    if (size <= offset) return;
    const buf = Buffer.alloc(size - offset);
    fd = openSync(EVENTS, 'r');
    const n = readSync(fd, buf, 0, buf.length, offset);
    // Stop at the last full line, so a half-written line waits for the next poll.
    const end = buf.subarray(0, n).lastIndexOf(10) + 1;
    if (!end) return;
    offset += end;
    for (const line of buf.toString('utf8', 0, end).split('\n')) {
      if (!line) continue;
      try { JSON.parse(line); } catch { continue; }
      recent.push(line);
      for (const c of clients) c.write(`data: ${line}\n\n`);
    }
    if (recent.length > 4000) recent = recent.slice(-3000);
  } catch {} finally { if (fd !== undefined) closeSync(fd); }
}

const server = http.createServer((req, res) => {
  const port = server.address().port;
  // Refuse other host names, so a website cannot reach this server through DNS tricks.
  if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(req.headers.host)) { res.writeHead(403).end(); return; }
  const path = new URL(req.url, 'http://x').pathname;
  const send = (type, body) => res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': csp, 'cross-origin-resource-policy': 'same-origin' }).end(body);
  if (req.method === 'POST' && path === '/stop' && req.headers['x-roxas-id'] === id) { res.end('ok', () => quit()); return; }
  if (req.method === 'POST' && path === '/add' && req.headers['x-roxas-id'] === id) {
    let dir = '';
    req.on('data', b => { if (dir.length < 4000) dir += b; }).on('end', () => { if (dir && !known.includes(dir)) known.push(dir); res.end('ok'); });
    return;
  }
  if (req.method !== 'GET') { res.writeHead(405).end(); return; }
  if (path === '/') return send('text/html; charset=utf-8', index);
  if (path === '/id') return send('text/plain', id);
  if (path === '/viewers') return send('text/plain', String(clients.size));
  if (path === '/project') {
    const name = new URL(req.url, 'http://x').searchParams.get('name'), dir = name ? findProject(name, known) : project;
    return send('application/json', JSON.stringify(dir ? readProject(dir) : { name, chapters: [], tasks: { todo: 0, doing: 0, done: 0 }, phase: '', task: '' }));
  }
  if (path === '/events') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'cross-origin-resource-policy': 'same-origin' });
    res.write('event: reset\ndata: {}\n\n' + recent.map(l => `data: ${l}\n\n`).join('') + 'event: ready\ndata: {}\n\n');
    clients.add(res);
    req.on('close', () => { clients.delete(res); lastSeen = Date.now(); });
    return;
  }
  if (files[path]) return send('text/javascript; charset=utf-8', readFileSync(join(here, files[path])));
  res.writeHead(404).end();
});

function quit() {
  try { if (JSON.parse(readFileSync(FLAG, 'utf8')).id === id) { rmSync(FLAG); rmSync(EVENTS, { force: true }); } } catch {}
  process.exit(0);
}
process.on('SIGINT', quit);
process.on('SIGTERM', quit);

server.on('error', e => {
  if (e.code === 'EADDRINUSE' && !opt('--port')) server.listen(0, '127.0.0.1');
  else { console.error(e.message); process.exit(1); }
});
server.on('listening', () => {
  const port = server.address().port;
  writeFileSync(FLAG, JSON.stringify({ port, id, project }));
  setInterval(poll, 200);
  setInterval(() => {
    const now = new Date();
    try { utimesSync(FLAG, now, now); } catch {}
    for (const c of clients) c.write(': ping\n\n');
    if (clients.size) lastSeen = Date.now();
    else if (Date.now() - lastSeen > IDLE_MS) { console.log('No browser for 30 minutes. Closing.'); quit(); }
  }, 30_000);
  const url = `http://127.0.0.1:${port}/${suffix}`;
  console.log(`Roxas world: ${url}`);
  if (has('--open') || has('--auto')) openBrowser(url);
});
server.listen(Number(opt('--port') || 4813), '127.0.0.1');
