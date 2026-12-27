// Background life: things that happen on the island whether or not anyone is working.
import * as THREE from 'three';
import { kubo, palm, parol } from '/island.js';

const TAU = Math.PI * 2;
const lit = (color, glow = 0) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, emissive: glow ? color : 0, emissiveIntensity: glow });
const mesh = (parent, geo, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); parent.add(m); return m; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const between = (a, b) => a + Math.random() * (b - a);

const SEA = -1.3;
/** `sunDir` points to the setting sun, so its reflection lines up with the sky. */
export function createLife({ scene, places, trees, calm, sunDir }) {
  const updates = [];
  const every = fn => updates.push(fn);
  const blob = new THREE.IcosahedronGeometry(1, 1);

  // Clouds drift above the bay
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffd9c4, roughness: 1, flatShading: true, transparent: true, opacity: 0.85, emissive: 0xc9707a, emissiveIntensity: 0.25 });
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    for (let k = 0; k < 5; k++) mesh(g, blob, cloudMat, (k - 2) * 2.2, between(-0.4, 0.6), between(-1, 1)).scale.set(between(1.6, 2.8), between(0.7, 1.2), between(1.3, 2));
    const r = between(70, 105), y = between(16, 32), speed = between(0.004, 0.01);
    let a = i / 9 * TAU;
    every(dt => { a += dt * speed; g.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.rotation.y = -a + Math.PI / 2; });
    scene.add(g);
  }

  // The bay, with the sunset laid across it. Same plain colours as the sky, so they meet at the horizon.
  const time = { value: 0 };
  mesh(scene, new THREE.CircleGeometry(198, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { t: time, sun: { value: sunDir } },
    vertexShader: 'varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 w; uniform float t; uniform vec3 sun;
      void main(){ float d = length(w.xz);
        vec3 c = mix(vec3(.16,.34,.42), vec3(.42,.36,.46), smoothstep(26., 90., d)); c = mix(c, vec3(.95,.6,.4), smoothstep(80., 196., d));
        float wave = sin(w.x * .55 + t * .7 + sin(w.z * .23) * 2.) + sin(w.z * .8 - t * .6 + sin(w.x * .31 + t * .2) * 2.);
        float near = 1. - smoothstep(40., 130., d);
        c += vec3(.10,.11,.10) * smoothstep(1.35, 1.6, wave) * near;
        vec2 to = normalize(w.xz - cameraPosition.xz); float path = pow(max(dot(to, normalize(sun.xz)), 0.), 90.);
        c += vec3(1.,.62,.28) * path * (.3 + .5 * smoothstep(.3, 1.5, wave));
        float foam = smoothstep(.55, .0, abs(d - 26.6 - sin(t * .8 + atan(w.z, w.x) * 9.) * .25)); c = mix(c, vec3(1.,.93,.84), foam * .55);
        gl_FragColor = vec4(c, 1.); }`,
  }), 0, SEA, 0);
  every((dt, t) => { time.value = t; });

  // Mountains across the water
  const far = new THREE.MeshBasicMaterial({ color: 0x9a5468, fog: false });
  for (let i = 0; i < 13; i++) { const a = -2.75 + i * 0.2, m = mesh(scene, new THREE.ConeGeometry(16 + (i * 7 % 5) * 3, 7 + (i * 5 % 7) * 1.6, 6), far, Math.cos(a) * 178, SEA + 3, Math.sin(a) * 178); m.rotation.y = i; }

  // Small neighbour islands with a lit house
  for (const [a, r, s] of [[3.9, 62, 1], [5.35, 72, 1.3], [2.6, 58, 0.8], [0.4, 66, 0.9]]) {
    const g = new THREE.Group(); g.scale.setScalar(s); g.position.set(Math.cos(a) * r, SEA + 0.35, Math.sin(a) * r); g.rotation.y = -a - Math.PI / 2; scene.add(g);
    mesh(g, new THREE.CylinderGeometry(5, 6, 0.9, 14), lit(0xe3c08c), 0, -0.45); mesh(g, new THREE.CylinderGeometry(4, 4.4, 0.4, 14), lit(0x7f9450), 0, 0.05);
    kubo(g, 0.6, 0); palm(g, -2.2, 0.8, 1, 2.6, 1); palm(g, -1.4, -1.8, 1.25, 4, 2);
  }

  // Bangka: outrigger boats with striped sails, circling the island
  const stripes = [[0xe8553c, 0xffc93c, 0x2f8f8a, 0xf5ead6], [0x3c6fc0, 0xffc93c, 0xe8553c, 0x5aa050], [0x8a4fa0, 0xff8a4c, 0xffe066, 0xe0507a], [0x2f8f8a, 0xf5ead6, 0xe8553c, 0xffc93c]];
  stripes.forEach((colors, i) => {
    const g = new THREE.Group(); scene.add(g);
    const hull = mesh(g, new THREE.SphereGeometry(1, 10, 6), lit(0xf5ead6), 0, 0.15); hull.scale.set(0.42, 0.42, 2.5); mesh(g, box(0.62, 0.12, 3.4), lit(colors[0]), 0, 0.48);
    for (const x of [-1.5, 1.5]) mesh(g, new THREE.CylinderGeometry(0.07, 0.07, 3.6, 5), lit(0xc9a75c), x, 0.12).rotation.x = Math.PI / 2;
    for (const z of [-0.9, 0.9]) mesh(g, box(3, 0.06, 0.08), lit(0xc9a75c), 0, 0.5, z);
    mesh(g, new THREE.CylinderGeometry(0.05, 0.06, 4.2, 5), lit(0x7d4f3d), 0, 2.4, 0.3);
    colors.forEach((c, k) => { // a tall triangle, cut into upright stripes
      const z0 = k * 0.6, z1 = z0 + 0.6, top = z => 4.4 - z * 1.45, m = lit(c, 0.25); m.side = THREE.DoubleSide;
      const v = [[0, 0.9, z0], [0, 0.9, z1], [0, top(z1), z1], [0, 0.9, z0], [0, top(z1), z1], [0, top(z0), z0]].flat();
      const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); mesh(g, geo, m, 0, 0, 0.3).rotation.y = Math.PI + 0.35;
    });
    const r = 32 + i * 6, speed = 0.028 - i * 0.004; let a = i * 1.7 + 3.6;
    every((dt, t) => { a += dt * speed; g.position.set(Math.cos(a) * r, SEA + Math.sin(t * 0.9 + i) * 0.1, Math.sin(a) * r); g.rotation.set(0, -a, Math.sin(t * 0.8 + i * 2) * 0.05); });
  });

  // A jeepney on the ring road. It stops at the front of the island once per lap, and brakes for anyone crossing.
  const R = 11.6, jeep = new THREE.Group(); scene.add(jeep);
  const road = mesh(scene, new THREE.RingGeometry(R - 1.05, R + 1.05, 64).rotateX(-Math.PI / 2), lit(0x7a6668), 0, 0.12); road.receiveShadow = true;
  const mover = new THREE.Object3D(), dashes = new THREE.InstancedMesh(box(0.1, 0.02, 0.7), lit(0xf5ead6), 36);
  for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; mover.position.set(Math.cos(a) * R, 0.13, Math.sin(a) * R); mover.rotation.set(0, -a, 0); mover.updateMatrix(); dashes.setMatrixAt(i, mover.matrix); }
  scene.add(dashes);
  const chrome = lit(0xdfe3e6), rim = lit(0x2f2a33);
  for (const [w, h, d, m, x, y, z] of [
    [1.3, 0.62, 2.5, chrome, 0, 0.78, -0.45], [1.2, 0.5, 1, chrome, 0, 0.74, 1.25], [1.5, 0.12, 2.9, lit(0xe8553c), 0, 2, -0.3], [1.34, 0.16, 2.52, lit(0x2f7fc0), 0, 0.98, -0.45], [1.33, 0.1, 2.53, lit(0xffc93c), 0, 0.72, -0.45],
    [1.1, 0.14, 0.9, lit(0xffc93c), 0, 1.02, 1.25], [0.9, 0.3, 0.05, rim, 0, 0.75, 1.77], [1.4, 0.14, 0.14, chrome, 0, 0.45, 1.82], [1.35, 0.3, 0.1, lit(0x3f9a5a, 0.3), 0, 2.2, 1.05], [0.5, 0.3, 0.6, lit(0x9a6a40), -0.2, 2.2, -0.6], [0.4, 0.22, 0.4, lit(0x3f9a5a), 0.35, 2.17, -1.1],
  ]) mesh(jeep, box(w, h, d), m, x, y, z).castShadow = true;
  for (const x of [-0.62, 0.62]) {
    for (const z of [-1.65, -0.85, -0.05, 0.75]) mesh(jeep, box(0.07, 0.95, 0.07), chrome, x, 1.5, z);
    for (const z of [-1.05, 1.25]) { const w = mesh(jeep, new THREE.CylinderGeometry(0.36, 0.36, 0.22, 12), rim, x, 0.37, z); w.rotation.z = Math.PI / 2; }
    mesh(jeep, new THREE.SphereGeometry(0.13, 8, 6), lit(0xfff2c4, 1.8), x * 0.75, 0.85, 1.8);
    mesh(jeep, new THREE.ConeGeometry(0.07, 0.28, 5), chrome, x * 0.6, 1.23, 1.5); // the little ornaments on the hood
  }
  let along = 2.6, speed = 0.16, wait = 0;
  every((dt, t, busy) => {
    const toStop = ((Math.PI / 2 - along) % TAU + TAU) % TAU;
    const blocked = (busy.people || []).some(p => { const ahead = ((Math.atan2(p.z, p.x) - along) % TAU + TAU) % TAU; return Math.abs(Math.hypot(p.x, p.z) - R) < 2 && ahead < 0.45; });
    if (wait > 0) { wait -= dt; speed = 0; if (wait <= 0) along += 0.012; }
    else { speed += ((blocked ? 0 : toStop < 0.5 ? 0.03 + toStop * 0.24 : 0.16) - speed) * Math.min(1, dt * (blocked ? 6 : 1.5)); if (toStop < 0.01) wait = 5; }
    along += speed * dt;
    jeep.position.set(Math.cos(along) * R, 0.1 + (speed > 0.02 ? Math.sin(t * 13) * 0.012 : 0), Math.sin(along) * R); jeep.rotation.y = -along;
  });

  // Banderitas: fiesta flags strung from the lighthouse to six poles, each with a parol
  const PER = 15, flag = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.2, 0, 0, 0, -0.5, 0, 0.2, 0, 0], 3)); flag.computeVertexNormals();
  const flags = new THREE.InstancedMesh(flag, new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 1 }), PER * 6); flags.frustumCulled = false; scene.add(flags);
  const line = new THREE.LineBasicMaterial({ color: 0x5a3d45 }), at = [];
  for (let i = 0; i < 6; i++) {
    const a = (i + 0.5) / 6 * TAU, c = Math.cos(a), s = Math.sin(a), pts = [];
    mesh(scene, new THREE.CylinderGeometry(0.07, 0.1, 4.6, 6), lit(0xc9a75c), c * 13.6, 2.3, s * 13.6).castShadow = true;
    parol(scene, 0.5, lit([0xff6a5a, 0xffc93c, 0x5fd0a0][i % 3], 0.9), c * 13.6, 5.2, s * 13.6);
    const hang = k => [c * (1.5 + k * 12.1), 9.6 - k * 5.1 - Math.sin(k * Math.PI) * 1.5, s * (1.5 + k * 12.1)];
    for (let k = 0; k <= 20; k++) pts.push(new THREE.Vector3(...hang(k / 20)));
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), line));
    for (let k = 0; k < PER; k++) { flags.setColorAt(at.length, new THREE.Color([0xe8553c, 0xffc93c, 0x3c8fd0, 0x5fb060, 0xf5ead6][(k + i) % 5])); at.push([...hang((k + 1) / (PER + 1)), -a]); }
  }
  every((dt, t) => { at.forEach(([x, y, z, ry], i) => { mover.position.set(x, y, z); mover.rotation.set(Math.sin(t * 2.2 + i * 0.6) * 0.35, ry, 0, 'YXZ'); mover.updateMatrix(); flags.setMatrixAt(i, mover.matrix); }); flags.instanceMatrix.needsUpdate = true; });

  // A flock of birds
  const wing = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.25, 0, 0, -0.25, 1, 0, -0.1], 3));
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x3c2740, side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group(), left = new THREE.Mesh(wing, birdMat), right = new THREE.Mesh(wing, birdMat); right.scale.x = -1; g.add(left, right); g.scale.setScalar(0.6); scene.add(g);
    const lag = i * 0.055, off = [between(-2, 2), between(-1, 1), between(-2, 2)], own = between(0, 6);
    const at = (t, v) => v.set(Math.cos(t * 0.13) * 27 + off[0], 17 + Math.sin(t * 0.21) * 4 + off[1], Math.sin(t * 0.17) * 20 - 6 + off[2]);
    const ahead = new THREE.Vector3();
    every((dt, t) => { const flap = Math.sin(t * 9 + own) * 0.6 * (Math.sin(t * 0.7 + own) > -0.3 ? 1 : 0.15); left.rotation.z = flap; right.rotation.z = -flap; at(t - lag, g.position); g.lookAt(at(t - lag + 0.4, ahead)); });
  }

  // Two kites above the bay
  for (const [i, color] of [0xe8553c, 0xffc93c].entries()) {
    const g = new THREE.Group(), m = lit(color, 0.3); m.side = THREE.DoubleSide; scene.add(g);
    mesh(g, new THREE.CircleGeometry(1.2, 4), m).scale.set(0.8, 1.15, 1); mesh(g, box(0.05, 2.7, 0.05), lit(0x7d4f3d), 0, 0, -0.04);
    const bows = Array.from({ length: 5 }, (_, k) => mesh(g, box(0.36, 0.14, 0.03), lit(k % 2 ? 0xf5ead6 : 0x3c8fd0), 0, -1.7 - k * 0.5));
    every((dt, t) => { const k = t * 0.4 + i * 3; g.position.set(-33 + i * 68 + Math.sin(k) * 2.5, 15 + i * 2 + Math.sin(k * 2) * 0.9, -40 + Math.cos(k) * 2); g.rotation.z = Math.sin(k * 1.3) * 0.35; bows.forEach((b, n) => { b.position.x = Math.sin(t * 2.5 - n * 0.8) * 0.13 * (n + 1); }); });
  }

  // Palm leaves sway
  for (const [i, m] of trees.entries()) every((dt, t) => { m.rotation.z = Math.sin(t * 0.9 + i) * 0.06; m.rotation.x = Math.cos(t * 0.7 + i * 2) * 0.05; });

  // Fireflies
  const FLIES = 60, spot = new Float32Array(FLIES * 3), base = Array.from({ length: FLIES }, () => { const a = Math.random() * TAU, r = between(8, 22); return [Math.cos(a) * r, between(0.6, 3.2), Math.sin(a) * r, Math.random() * 20]; });
  const flyGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(spot, 3));
  const flyMat = new THREE.PointsMaterial({ color: 0xffe28a, size: 0.2, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const flies = new THREE.Points(flyGeo, flyMat); flies.frustumCulled = false; scene.add(flies);
  every((dt, t) => { base.forEach(([x, y, z, s], i) => { spot[i * 3] = x + Math.sin(t * 0.5 + s) * 1.4; spot[i * 3 + 1] = y + Math.sin(t * 0.8 + s * 2) * 0.6; spot[i * 3 + 2] = z + Math.cos(t * 0.4 + s) * 1.4; }); flyGeo.attributes.position.needsUpdate = true; flyMat.opacity = 0.65 + Math.sin(t * 2) * 0.25; });

  // Forge smoke, thicker while builders work
  const chimney = places.builder.group.localToWorld(new THREE.Vector3(-0.8, 4.9, -2.3));
  for (let i = 0; i < 9; i++) {
    const m = mesh(scene, blob, new THREE.MeshStandardMaterial({ color: 0xcbb3b8, transparent: true, depthWrite: false, roughness: 1 }));
    let age = i / 9;
    every((dt, t, busy) => { age = (age + dt * 0.16) % 1; m.position.set(chimney.x + age * 2.2 + Math.sin(t + i) * 0.2, chimney.y + age * 5, chimney.z + Math.cos(t * 0.8 + i) * 0.2); m.scale.setScalar(0.25 + age * 0.85); m.material.opacity = (1 - age) * (busy.builder ? 0.6 : 0.2); });
  }

  // Campfire and forge light
  const fire = new THREE.PointLight(0xff9040, 12, 11, 1.8); fire.position.copy(places.guest.group.localToWorld(new THREE.Vector3(1.9, 1.2, -1)));
  const forge = new THREE.PointLight(0xff7030, 6, 11, 1.8); forge.position.copy(places.builder.group.localToWorld(new THREE.Vector3(-0.8, 1.2, -0.3)));
  scene.add(fire, forge);
  const flicker = t => 0.8 + Math.sin(t * 11) * 0.12 + Math.sin(t * 23.7) * 0.1;
  every((dt, t, busy) => { fire.intensity = 12 * flicker(t); forge.intensity = (busy.builder ? 26 : 6) * flicker(t * 0.8 + 4); });

  // A cat that wanders around the square, and sits when it feels like it
  const cat = new THREE.Group(), fur = lit(0x4a3a48); scene.add(cat);
  mesh(cat, box(0.28, 0.28, 0.62), fur, 0, 0.36); const catHead = mesh(cat, box(0.28, 0.26, 0.26), fur, 0, 0.58, 0.38);
  for (const x of [-0.09, 0.09]) { mesh(catHead, new THREE.ConeGeometry(0.06, 0.13, 4), fur, x, 0.18); mesh(catHead, box(0.04, 0.04, 0.02), lit(0xc8f08a, 1.2), x * 0.8, 0.02, 0.14); }
  const legs = [[-0.09, 0.2], [0.09, 0.2], [-0.09, -0.2], [0.09, -0.2]].map(([x, z]) => mesh(cat, box(0.07, 0.26, 0.07), fur, x, 0.13, z));
  const tail = new THREE.Group(); tail.position.set(0, 0.45, -0.3); mesh(tail, box(0.06, 0.45, 0.06), fur, 0, 0.2); cat.add(tail);
  let ca = 0.8, cr = 6.2, goal = 2, rest = 3;
  every((dt, t) => {
    const gap = goal - ca, walking = rest <= 0 && Math.abs(gap) > 0.03;
    if (walking) { ca += Math.sign(gap) * dt * 0.17; cr += Math.sin(t * 0.4) * dt * 0.15; }
    else if (rest <= 0) { rest = between(4, 12); goal = ca + between(-2.6, 2.6); }
    else rest -= dt;
    cat.position.set(Math.cos(ca) * cr, 0.2, Math.sin(ca) * cr);
    if (walking) cat.rotation.y = -ca + (gap > 0 ? 0 : Math.PI);
    legs.forEach((l, i) => { l.rotation.x = walking ? Math.sin(t * 10 + (i % 3 ? Math.PI : 0)) * 0.5 : 0; });
    tail.rotation.set(-0.5 + Math.sin(t * 1.7) * 0.15, 0, Math.sin(t * 1.3) * 0.45); catHead.rotation.y = walking ? 0 : Math.sin(t * 0.6) * 0.7;
  });

  for (const fn of updates) fn(0, 0, {});
  return { update(dt, t, busy) { if (!calm) for (const fn of updates) fn(dt, t, busy); } };
}
