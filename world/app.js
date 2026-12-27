import * as THREE from 'three';
import { OrbitControls } from '/OrbitControls.js';
import { PLACES, ROLES, STAGES, apply, asleep, current, newWorld, prune, whoIs, whoIsAt } from '/state.js';
import { demoProject, playDemo } from '/demo.js';
import { createLife } from '/life.js';
import { G, PROPS, add, buildLighthouse, mat, materials, palm, parol } from '/island.js';
import { createLead } from '/lead.js';
import { createPerson } from '/people.js';
import { createMusic } from '/music.js';

const $ = id => document.getElementById(id);
const demo = new URLSearchParams(location.search).has('demo');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const station = role => (role === 'scout' ? 'guest' : role); // scouts share the camp with guests
const text = (tag, cls, s) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = s; return e; };
const css = c => '#' + c.toString(16).padStart(6, '0');
let world = newWorld();
const blank = name => ({ name, chapters: [], tasks: { todo: 0, doing: 0, done: 0 }, phase: '', task: '', next: '', avoid: [] });
let project = blank('Roxas world');

// ---------- Scene ----------
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
catch { fail('This browser could not start 3D graphics. The activity list still works.'); }
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xe08a68, 75, 210);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 400);
camera.position.set(0, 18, 50); // low enough to see the sunset, and far enough back to see the lead resting at the front rim
let dirty = true, wasAsleep = false;
let controls, touched = -1e9, flight = null, focus = null;
if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  $('view').append(renderer.domElement);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 4, 0);
  controls.enableDamping = true; controls.enablePan = false;
  controls.minDistance = 5; controls.maxDistance = 75; controls.maxPolarAngle = 1.45;
  controls.autoRotateSpeed = 0.75; // one turn in about 80 seconds
  for (const type of ['start', 'end']) controls.addEventListener(type, () => { touched = performance.now(); flight = null; });
  renderer.domElement.addEventListener('wheel', () => { touched = performance.now(); }, { passive: true });
}
function fail(msg) { $('error').textContent = msg; $('error').hidden = false; }

// ---------- Labels ----------
const labels = new Set(), v = new THREE.Vector3();
function label(cls) {
  const el = document.createElement('div'); el.className = 'tag ' + cls;
  const l = { el, pos: new THREE.Vector3() }; labels.add(l); $('labels').append(el);
  return l;
}
function sign(key, pos) { const l = label('place'); l.el.textContent = PLACES[key].name; if (PLACES[key].local) l.el.append(text('span', 'local', PLACES[key].local)); l.pos.copy(pos); l.el.addEventListener('click', () => { tour = -1; visit(key); }); }
function placeLabels() {
  const taken = [];
  for (const l of labels) {
    v.copy(l.pos).project(camera);
    l.x = (v.x + 1) / 2 * innerWidth; l.y = (1 - v.y) / 2 * innerHeight; l.z = v.z;
  }
  // Nearest first; a label that would cover another one moves up.
  for (const l of [...labels].sort((p, q) => p.z - q.z)) {
    l.el.style.display = l.z < 1 ? '' : 'none';
    if (l.z >= 1) continue;
    if (l.el.className === 'tag who') {
      const w = l.el.offsetWidth + 8, h = l.el.offsetHeight + 4;
      for (let n = 0; n < 12; n++) {
        const hit = taken.find(o => Math.abs(o.x - l.x) < (o.w + w) / 2 && l.y > o.y - o.h && l.y - h < o.y);
        if (!hit) break;
        l.y = hit.y - hit.h;
      }
      taken.push({ x: l.x, y: l.y, w, h });
    }
    l.el.style.transform = `translate(${l.x}px, ${l.y}px) translate(-50%, -100%)`;
    l.el.style.zIndex = l.el.className === 'tag who' ? 2 : 1;
  }
}

// Sunset over the bay, with the sun low behind the island
const sunDir = new THREE.Vector3(-0.3, 0.075, -1).normalize();
const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 32), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: { sun: { value: sunDir } },
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec3 p; uniform vec3 sun; void main(){ vec3 n = normalize(p); float h = n.y, s = dot(n, sun);
    vec3 c = mix(vec3(.99,.70,.38), vec3(.90,.44,.40), smoothstep(0.,.17,h));
    c = mix(c, vec3(.46,.25,.46), smoothstep(.13,.42,h)); c = mix(c, vec3(.17,.12,.32), smoothstep(.38,.8,h));
    c += vec3(.5,.3,.1) * pow(max(s, 0.), 24.) * .55; c = mix(c, vec3(1.,.93,.70), smoothstep(.9962,.9968,s)); gl_FragColor = vec4(c,1.); }`,
}));
scene.add(sky, new THREE.HemisphereLight(0xffc9a0, 0x4a2f5c, 1.5));
const sun = new THREE.DirectionalLight(0xffb070, 2.6);
sun.position.set(-32, 26, 18); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008;
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, far: 110 });
scene.add(sun);
const stars = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 260 }, () => {
  const a = Math.random() * 6.283, h = 0.45 + Math.random() * 0.5, r = Math.sqrt(1 - h * h);
  return [Math.cos(a) * r * 180, h * 180, Math.sin(a) * r * 180];
}).flat(), 3));
scene.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xffeedd, size: 0.9, fog: false })));

// The island: grass, a stone seawall, and a strip of sand
const { stone, wood } = materials;
add(scene, G.cyl(24, 24, 2, 48), mat(0x83944f), 0, -1, 0); add(scene, G.cyl(24.25, 24.4, 1.5, 48), stone, 0, -0.95, 0); add(scene, G.cyl(25.2, 27.5, 0.7, 48), mat(0xe3c08c), 0, -1.3, 0);
add(scene, G.cyl(7.5, 7.5, 0.3, 32), stone, 0, 0.05, 0);

// The lighthouse, and one star lantern for each chapter
const { beam } = buildLighthouse(scene);
const lamps = Array.from({ length: 5 }, (_, i) => {
  const a = (i - 2) * 0.42 + Math.PI / 2, x = Math.cos(a) * 6.6, z = Math.sin(a) * 6.6;
  add(scene, G.cyl(0.07, 0.11, 1.9, 6), materials.bamboo, x, 1, z);
  return parol(scene, 0.42, mat(0x6d5a78), x, 2.6, z, Math.PI / 2 - a);
});

// Places for each role. Each has an invisible shape to click, and a view to fly to.
const places = {}, spots = {}, picks = [];
function spot(key, x, z, r, h, from, look) {
  const m = new THREE.Mesh(G.cyl(r, r, h, 12), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, h / 2, z); m.userData.key = key;
  scene.add(m); m.updateMatrixWorld(); picks.push(m); spots[key] = { from, look };
}
const order = ['researcher', 'builder', 'writer', 'formatter', 'evaluator', 'guest'];
order.forEach((role, i) => {
  const a = i / order.length * Math.PI * 2, front = Math.sin(a) > 0.1;
  const g = new THREE.Group(); g.position.set(Math.cos(a) * 17, 0, Math.sin(a) * 17); g.rotation.y = -a + (front ? Math.PI / 2 : -Math.PI / 2); scene.add(g); // props never hide the agents from the first view
  const glow = mat(ROLES[role].color, 0.9), tint = mat(ROLES[role].color);
  add(g, G.cyl(3.8, 3.8, 0.2, 24), stone, 0, 0.03);
  const path = add(scene, G.box(1.5, 0.12, 6.5), stone, Math.cos(a) * 10.3, 0.02, Math.sin(a) * 10.3, -a - Math.PI / 2); path.castShadow = false;
  PROPS[role](g, tint, glow);
  places[role] = { group: g, angle: a };
  sign(role, g.position.clone().setY(role === 'evaluator' ? 9.2 : 5.9));
  spot(role, g.position.x, g.position.z, 3.8, role === 'evaluator' ? 8 : 5, g.localToWorld(new THREE.Vector3(0, 5.2, 10.5)), g.localToWorld(new THREE.Vector3(0, 1.7, -0.6)));
});
sign('orchestrator', new THREE.Vector3(0, 16, 0));
spot('orchestrator', 0, 0, 5, 14, new THREE.Vector3(3, 7.5, 18), new THREE.Vector3(0, 3.6, 0));
{ const p = rest(0), out = p.clone().setY(0).normalize(); spot('rest', p.x, p.z, 1.8, 3, out.clone().multiplyScalar(34).setY(5.5), out.clone().multiplyScalar(22.5).setY(0.8)); }
const trees = [];
for (let i = 0; i < 22; i++) {
  const a = (i + 0.5) / 22 * 6.283, near = order.some((_, k) => Math.abs(((a - k / 6 * 6.283 + 9.425) % 6.283) - Math.PI) < 0.24);
  if (near) continue;
  const r = 19 + (i * 7 % 5) * 0.7, x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.8 + (i * 5 % 4) * 0.15;
  trees.push(palm(scene, x, z, s, -a + (i % 3 - 1) * 0.6, i));
}

const life = createLife({ scene, places, trees, calm, sunDir });

// ---------- Characters: gray at first, gaining their own colour as they work ----------
const bodies = new Map();
const TOOL = { read: 0x7cc4ff, write: 0xffa35c, run: 0x8ce99a, web: 0xc9a0ff, delegate: 0xffd479, other: 0xffffff };

function freeSlot(role) {
  const used = new Set([...bodies.values()].filter(b => station(b.role) === station(role) && !b.leaving).map(b => b.slot));
  let i = 0; while (used.has(i)) i++;
  return i;
}
function home(role, slot) {
  if (role === 'orchestrator') { const a = Math.PI / 2 + (slot % 2 ? -1 : 1) * Math.ceil(slot / 2) * 0.5; return new THREE.Vector3(Math.cos(a) * 4.2, 0.2, Math.sin(a) * 4.2); }
  const row = Math.floor(slot / 4), col = slot % 4;
  return places[station(role)].group.localToWorld(new THREE.Vector3((col - 1.5) * 1.7, 0.15, 0.4 + row * 1.6));
}
/** Where the lead rests: the rim of the island, facing out to the sunset. */
function rest(slot) { const a = 1.75 + (slot % 2 ? -1 : 1) * Math.ceil(slot / 2) * 0.1; return new THREE.Vector3(Math.cos(a) * 23.3, 0.2, Math.sin(a) * 23.3); }
function makeBody(a) {
  return place(a, a.id === 'lead' ? createLead() : createPerson(a.id, a.role, ROLES[a.role].color));
}
function place(a, look) {
  const { g } = look, slot = freeSlot(a.role), target = look.wear && a.state !== 'working' ? rest(slot) : home(a.role, slot);
  g.position.copy(a.role === 'orchestrator' ? target : new THREE.Vector3(0, 0.2, 5));
  if (a.role === 'orchestrator') g.scale.setScalar(1.25);
  scene.add(g);
  const tag = label('who'); const name = document.createElement('b'), doing = document.createElement('i'); tag.el.append(name, doing);
  const b = { ...look, role: a.role, slot, target, tag, name, doing, pulse: 0, shake: 0, seed: Math.random() * 9, leaving: false, fade: 1 };
  bodies.set(a.id, b);
  return b;
}
function removeBody(id) {
  const b = bodies.get(id); if (!b) return;
  scene.remove(b.g); b.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  b.tag.el.remove(); labels.delete(b.tag); bodies.delete(id);
}
const sparks = [], sparkGeo = G.ball(0.13, 0);
function spark(from, color, to) {
  if (sparks.length > 80) return;
  const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color, transparent: true })); m.position.copy(from); scene.add(m);
  sparks.push({ m, from: from.clone(), to: to || from.clone().add(new THREE.Vector3(Math.random() - 0.5, 2.6, Math.random() - 0.5)), age: 0, life: to ? 1.6 : 1.1, arc: to ? 4 : 0 });
}
const head = b => b.g.position.clone().add(new THREE.Vector3(0, 2.2, 0));

let lit = ''; // whoever took the last step, for the lighthouse to point at
function react(fx, live) {
  if (!fx) return;
  if (fx.kind === 'close') { for (const id of fx.ids) if (bodies.has(id)) { const b = bodies.get(id); b.leaving = true; b.target = new THREE.Vector3(b.slot % 2 ? -3 : 3, 0.2, 4.6); } return; }
  if (live) music?.effect(fx.kind);
  const a = world.agents.get(fx.id); if (!a || !renderer) return;
  const b = bodies.get(fx.id) || makeBody(a);
  if (b.leaving && !a.end) { b.leaving = false; b.target = home(b.role, b.slot); }
  if (!live) { b.g.position.copy(b.target); return; }
  if (fx.kind === 'arrive') { b.leaving = false; b.target = home(b.role, b.slot); }
  if (fx.kind === 'tool') { b.pulse = 1; lit = fx.id; spark(head(b), TOOL[fx.tool]); }
  if (fx.kind === 'fail') { b.shake = 1; spark(head(b), 0xff4d5e); }
  if (fx.kind === 'finish') { b.leaving = true; b.target = new THREE.Vector3(b.slot % 2 ? -3 : 3, 0.2, 4.6); spark(head(b), ROLES[b.role].color, new THREE.Vector3(0, 10, 0)); }
}

// ---------- Sound ----------
// Browsers allow sound only after a click or key press, so the music waits for the first one.
let music, audio;
const saved = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const keep = (k, x) => { try { localStorage.setItem(k, x); } catch {} };
let wanted = saved('roxas-music', 'on') === 'on';
const workers = () => [...world.agents.values()].filter(a => a.role !== 'orchestrator' && a.state === 'working').length;
const level = () => 2.6 * ($('volume').value / 100) ** 1.6;
function showSound() {
  const on = !!music && wanted;
  $('music').textContent = on ? 'Music on' : 'Music off'; $('music').setAttribute('aria-pressed', String(on));
  $('hint').hidden = !wanted || !!music;
  $('track').hidden = !on; if (on) $('title').textContent = music.title;
}
function startMusic() {
  if (!wanted) return;
  if (!music) { try { audio = new AudioContext(); music = createMusic(audio); } catch { wanted = false; } }
  audio?.resume(); music?.volume(level()); showSound();
}
$('volume').value = saved('roxas-volume', '55');
$('volume').addEventListener('input', () => { keep('roxas-volume', $('volume').value); if (wanted) music?.volume(level()); });
$('music').addEventListener('click', e => { e.stopPropagation(); wanted = !(music && wanted); keep('roxas-music', wanted ? 'on' : 'off'); if (wanted) startMusic(); else { music?.volume(0); setTimeout(() => { if (!wanted) audio?.suspend(); }, 400); } showSound(); });
for (const type of ['pointerup', 'keydown']) addEventListener(type, e => { if (!music && !$('music').contains(e.target)) startMusic(); });
$('next').addEventListener('click', () => { music?.skip(); });
let lastHour = new Date().getHours();
setInterval(() => {
  const hour = new Date().getHours();
  if (music && wanted && audio.state === 'running') { music.plan(workers()); if ($('title').textContent !== music.title) $('title').textContent = music.title; if (hour !== lastHour) music.effect('bell'); }
  lastHour = hour;
}, 400);
showSound();

// ---------- Side panel ----------
function item(parent, build) { const li = document.createElement('li'); build(li); parent.append(li); }
// ---------- Visiting a place ----------
const OVERVIEW = { from: camera.position.clone(), look: new THREE.Vector3(0, 4, 0) };
function flyTo({ from, look }) {
  if (!renderer) return;
  const turn = p => Math.atan2(p.x, p.z), a = turn(camera.position), b = turn(from);
  flight = { t: 0, a, by: Math.atan2(Math.sin(b - a), Math.cos(b - a)), r: Math.hypot(camera.position.x, camera.position.z), r2: Math.hypot(from.x, from.z), y: camera.position.y, y2: from.y, look: controls.target.clone(), look2: look };
  if (calm) flight.t = 1; // reduced motion: go there at once
}
// ---------- The tour: what each stage is for, one place at a time ----------
let tour = -1;
function showTour(i) {
  const was = tour; tour = i >= 0 && i < STAGES.length ? i : -1;
  if (tour >= 0) visit(STAGES[tour].place); else if (was >= 0) visit(null);
  dirty = true;
}
$('tour-open').addEventListener('click', () => { showTour(0); tourCard(); $('tour-next').focus(); });
$('tour-back').addEventListener('click', () => showTour(tour - 1));
$('tour-next').addEventListener('click', () => { showTour(tour + 1); if (tour < 0) $('tour-open').focus(); });
$('tour-close').addEventListener('click', () => { showTour(-1); $('tour-open').focus(); });
function tourCard() {
  $('tour').hidden = tour < 0; if (tour < 0) return;
  const s = STAGES[tour];
  $('tour-count').textContent = `How Roxas works, ${tour + 1} of ${STAGES.length}`; $('tour-name').textContent = s.name; $('tour-about').textContent = s.about;
  $('tour-back').disabled = tour === 0; $('tour-next').textContent = tour === STAGES.length - 1 ? 'Finish' : 'Next';
}
function visit(key) {
  if (key === focus && tour < 0) key = null;
  focus = key; touched = -1e9; flyTo(key ? spots[key] : OVERVIEW); dirty = true;
}
$('back').addEventListener('click', () => { if (focus) visit(null); });
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (tour >= 0) showTour(-1); else if (focus) visit(null); });
for (const key of Object.keys(PLACES)) item($('places'), li => { const b = text('button', '', PLACES[key].name); b.type = 'button'; b.dataset.key = key; b.addEventListener('click', () => { tour = -1; visit(key); }); li.append(b); });
let drifting = saved('roxas-camera', calm ? 'off' : 'on') === 'on';
const showCamera = () => { $('camera').textContent = drifting ? 'Camera moving' : 'Camera still'; $('camera').setAttribute('aria-pressed', String(drifting)); };
$('camera').addEventListener('click', () => { drifting = !drifting; touched = -1e9; keep('roxas-camera', drifting ? 'on' : 'off'); showCamera(); });
showCamera();
if (renderer) {
  const ray = new THREE.Raycaster(), at = new THREE.Vector2(), view = renderer.domElement; let down = null;
  const under = e => { at.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(at, camera); return ray.intersectObjects(picks)[0]?.object.userData.key; };
  view.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  view.addEventListener('pointerup', e => { const tap = down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6; down = null; const key = tap && under(e); if (key && key !== focus) { tour = -1; visit(key); } });
  view.addEventListener('pointermove', e => { if (!e.buttons) view.style.cursor = under(e) ? 'pointer' : 'grab'; });
}
function moveCamera(dt, t, now) {
  if (flight) {
    const f = flight; f.t = Math.min(1, f.t + dt / 1.8);
    const k = f.t * f.t * (3 - 2 * f.t), a = f.a + f.by * k, r = f.r + (f.r2 - f.r) * k;
    camera.position.set(Math.sin(a) * r, f.y + (f.y2 - f.y) * k, Math.cos(a) * r); controls.target.lerpVectors(f.look, f.look2, k);
    if (f.t === 1) flight = null;
  }
  const free = drifting && !flight && now - touched > 6000; // after you move the view, it waits a little before drifting again
  controls.autoRotate = free && !focus;
  if (!free) return;
  if (focus) camera.position.sub(controls.target).applyAxisAngle(camera.up, Math.cos(t * 0.35) * 0.1 * dt).add(controls.target); // a slow sway, so the props never hide the agents
  else camera.position.y += Math.sin(t * 0.12) * 0.45 * dt;
}
function placeCard() {
  $('place').hidden = !focus || tour >= 0;
  for (const b of $('places').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.key === focus));
  if (!focus) return;
  $('place-name').textContent = PLACES[focus].name + (PLACES[focus].local ? ` · ${PLACES[focus].local}` : ''); $('place-about').textContent = PLACES[focus].about; $('place-who').replaceChildren();
  const here = whoIsAt(world, focus);
  if (!here.length) item($('place-who'), li => { li.className = 'sub'; li.textContent = 'Nobody is here right now.'; });
  for (const a of here) item($('place-who'), li => li.append(text('strong', '', whoIs(a)), text('span', 'sub', a.model ? `  ${a.model}` : ''), ...(a.task ? [text('div', 'sub', a.task)] : []), text('div', 'sub', doingNow(a))));
}
const doingNow = a => (asleep(a, Date.now()) ? 'Asleep' : a.doing);
function panel() {
  const now = current(world), step = project.task ? `Task ${project.task}` : project.phase;
  if (now.project && now.project !== showing) load(now.project);
  $('name').textContent = project.name;
  $('doing').textContent = now.doing; $('detail').textContent = now.detail ? `File: ${now.detail}` : ''; $('last').textContent = now.last ? `Before that: ${now.last}` : '';
  $('stages').replaceChildren();
  for (const s of STAGES) item($('stages'), li => { const on = s.key === now.stage; li.className = on ? 'on' : ''; if (on) li.setAttribute('aria-current', 'step'); li.append(text('strong', '', s.name), text('span', 'sub', s.short)); });
  $('turn').hidden = !!now.stage || now.doing !== 'Waiting for you';
  $('notes').hidden = !project.next && !project.avoid?.length;
  $('next-step').textContent = project.next ? `Next: ${project.next}` : ''; $('avoid-title').hidden = !project.avoid?.length;
  $('avoid').replaceChildren(); for (const x of project.avoid || []) item($('avoid'), li => { li.textContent = x; });
  $('step').textContent = step.length > 140 ? `${step.slice(0, 139).trimEnd()}…` : step;
  document.title = `${project.name}: ${now.doing}`;
  $('chapters').replaceChildren();
  if (!project.chapters.length) item($('chapters'), li => { li.textContent = 'No written plan here. It is optional.'; });
  for (const c of project.chapters) item($('chapters'), li => { li.className = c.done ? 'done' : ''; li.textContent = `${c.done ? '✓' : '○'} ${c.n}. ${c.title}`; });
  const t = project.tasks; $('tasks').textContent = t.todo + t.doing + t.done ? `Tasks: ${t.done} done, ${t.doing} in progress, ${t.todo} to do` : '';
  lamps.forEach((l, i) => { const on = project.chapters.find(c => c.n === i + 1)?.done; l.material.color.set(on ? 0xffc56b : 0x6d5a78); l.material.emissive.set(on ? 0xffa030 : 0); l.material.emissiveIntensity = on ? 1.1 : 0; });
  $('agents').replaceChildren();
  for (const a of world.agents.values()) item($('agents'), li => {
    const dot = text('span', 'dot', ''); dot.style.background = css(ROLES[a.role].color);
    const who = whoIs(a);
    li.append(dot, text('strong', '', who), text('span', 'sub', a.model ? `  ${a.model}` : ''));
    if (a.role === 'orchestrator' && a.project) li.append(text('div', 'sub', a.project));
    li.append(text('div', 'sub', ROLES[a.role].does));
    if (a.task) li.append(text('div', 'job', a.task));
    li.append(text('div', 'job', doingNow(a) + (a.detail ? ` (${a.detail})` : '')), text('div', 'sub', `${a.calls} step${a.calls === 1 ? '' : 's'} so far${a.fails ? `, ${a.fails} problem${a.fails === 1 ? '' : 's'} hit` : ''}`));
  });
  $('log').replaceChildren();
  for (const l of world.log.slice(-8).reverse()) item($('log'), li => { li.textContent = l.text; });
  placeCard(); tourCard();
}
// The project on show follows the work, not the folder the chat was opened in.
let showing = '';
function load(name = showing) {
  if (demo) return;
  if (name !== showing) { showing = name; project = blank(name); }
  fetch(`/project?name=${encodeURIComponent(name)}`).then(r => r.json()).then(p => { if (name === showing) { project = p; dirty = true; } }).catch(() => {});
}
const greet = () => { if (renderer && !bodies.has('lead')) makeBody(world.agents.get('lead')); };
greet();
function take(ev, live) { react(apply(world, ev), live); dirty = true; }

// ---------- Data ----------
if (demo) {
  project = demoProject; $('demo').hidden = false; $('link').textContent = 'Click a place to visit it. Drag to look around.';
  playDemo(ev => take(ev, true));
} else {
  let live = false, version;
  const es = new EventSource('/events');
  es.addEventListener('reset', m => { const v = JSON.parse(m.data).version; if (version && v !== version) { location.reload(); return; } version = v; live = false; for (const id of [...bodies.keys()]) removeBody(id); world = newWorld(); greet(); dirty = true; });
  es.addEventListener('ready', () => { live = true; for (const id of prune(world, Date.now())) removeBody(id); $('link').textContent = 'Live. Click a place to visit it. Drag to look around.'; });
  es.onmessage = m => { try { take(JSON.parse(m.data), live); } catch (e) { console.error(e); } };
  es.onerror = () => { $('link').textContent = 'Disconnected. Run /roxas:world to open it again.'; };
  load(); setInterval(() => load(), 5000);
}
setInterval(() => { for (const id of prune(world, Date.now())) { removeBody(id); dirty = true; } const s = asleep(world.agents.get('lead'), Date.now()); if (s !== wasAsleep) { wasAsleep = s; dirty = true; } if (dirty) { dirty = false; panel(); } }, 250);

// ---------- Animation ----------
function resize() { if (!renderer) return; renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); if (innerWidth > 700) camera.setViewOffset(innerWidth, innerHeight, -150, 0, innerWidth, innerHeight); else camera.clearViewOffset(); }
addEventListener('resize', resize); resize();
let before = performance.now();
const dir = new THREE.Vector3();
function frame(now) {
  const dt = Math.min((now - before) / 1000, 0.1), t = now / 1000; before = now;
  for (const [id, b] of bodies) {
    const a = world.agents.get(id); if (!a) continue;
    if (b.wear) b.target = a.state === 'working' ? home(b.role, b.slot) : rest(b.slot);
    dir.subVectors(b.target, b.g.position).setY(0);
    const far = dir.length(), moving = far > 0.08;
    if (moving) {
      // Walk around the tower rather than through it.
      const next = b.g.position.clone().addScaledVector(dir.normalize(), Math.min(far, dt * 6.5));
      const r = Math.hypot(next.x, next.z); if (r < 3.4) { next.x *= 3.4 / (r || 1); next.z *= 3.4 / (r || 1); const s = Math.sin(dt * 2), c = Math.cos(dt * 2); [next.x, next.z] = [next.x * c - next.z * s, next.x * s + next.z * c]; }
      b.g.position.set(next.x, b.g.position.y, next.z);
    }
    const face = moving ? Math.atan2(dir.x, dir.z) : b.role === 'orchestrator' ? Math.atan2(b.g.position.x, b.g.position.z) : Math.atan2(-b.g.position.x, -b.g.position.z) + (Math.sin(places[station(b.role)].angle) > 0.1 ? 2.3 : 0); // near the front, half turned to you
    b.g.rotation.y += Math.atan2(Math.sin(face - b.g.rotation.y), Math.cos(face - b.g.rotation.y)) * Math.min(1, dt * 8);
    b.pulse = Math.max(0, b.pulse - dt * 0.6); b.shake = Math.max(0, b.shake - dt * 1.2);
    const busy = a.state === 'working', step = moving ? Math.abs(Math.sin(t * 9 + b.seed)) * 0.18 : busy ? Math.sin(t * 2.4 + b.seed) * 0.04 + 0.04 : 0;
    b.g.position.y = b.target.y + (calm ? 0 : step);
    b.g.rotation.z = calm ? 0 : Math.sin(t * 40) * 0.1 * b.shake;
    b.arms.forEach((p, i) => { p.rotation.x = calm ? 0 : moving ? Math.sin(t * 9 + i * Math.PI) * 0.7 : busy ? -0.7 - Math.sin(t * 7 + i * 1.7) * (0.15 + b.pulse * 0.5) : 0; });
    const own = Math.min(1, a.calls / 8);
    if (b.wear) {
      const helpers = busy && [...world.agents.values()].some(x => x.session === a.session && x.role !== 'orchestrator' && !x.end);
      if (b.wear(busy, helpers)) for (let i = 0; i < 6; i++) spark(head(b), busy ? 0x5fc4cc : 0xffc56b);
      const night = asleep(a, Date.now());
      b.move(t, moving, busy, calm, night);
      b.low = (b.low ?? 0) + ((night && !moving ? 1.9 : 0) - (b.low ?? 0)) * Math.min(1, dt * 4);
      b.sit = (b.sit ?? 0) + ((busy || moving || night ? 0 : 1) - (b.sit ?? 0)) * Math.min(1, dt * 5);
      b.g.position.y -= b.sit * (b.hip * 1.25 + 0.05);
    } else { b.paint(own, b.pulse); b.stride(t, moving, calm); }
    if (b.leaving && !moving) { b.fade = Math.max(0.001, b.fade - dt * 0.9); b.g.scale.setScalar(b.fade); b.tag.el.style.opacity = b.fade < 0.6 ? 0 : 1; } else if (!b.leaving && b.fade < 1) { b.fade = 1; b.g.scale.setScalar(b.role === 'orchestrator' ? 1.25 : 1); b.tag.el.style.opacity = 1; }
    b.tag.pos.copy(b.g.position); b.tag.pos.y += (b.role === 'orchestrator' ? 3.5 : 2.7) - (b.low ?? 0);
    const who = whoIs(a) + (a.model ? ` · ${a.model}` : '');
    if (b.name.textContent !== who) b.name.textContent = who;
    const doing = doingNow(a); if (b.doing.textContent !== doing) b.doing.textContent = doing;
  }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i]; s.age += dt; const k = Math.min(1, s.age / s.life);
    s.m.position.lerpVectors(s.from, s.to, k); s.m.position.y += Math.sin(k * Math.PI) * s.arc; s.m.material.opacity = 1 - k * k;
    if (k >= 1) { scene.remove(s.m); s.m.material.dispose(); sparks.splice(i, 1); }
  }
  life.update(dt, t, { people: [...bodies.values()].map(b => b.g.position), builder: [...world.agents.values()].some(a => a.role === 'builder' && a.state === 'working') });
  const seen = bodies.get(lit), helper = seen && seen.role !== 'orchestrator' && !seen.leaving;
  if (helper) { const to = Math.atan2(seen.g.position.x, seen.g.position.z), gap = Math.atan2(Math.sin(to - beam.rotation.y), Math.cos(to - beam.rotation.y)); beam.rotation.y += gap * (calm ? 1 : Math.min(1, dt * 1.8)); }
  else if (!calm) beam.rotation.y += dt * 0.25;
  moveCamera(dt, t, now); controls.update(dt); renderer.render(scene, camera); placeLabels();
}
if (renderer) renderer.setAnimationLoop(frame);
panel();
