// Background life: things that happen on the island whether or not anyone is working.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const lit = (color, glow = 0) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, emissive: glow ? color : 0, emissiveIntensity: glow });
const mesh = (parent, geo, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); parent.add(m); return m; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const between = (a, b) => a + Math.random() * (b - a);

export function createLife({ scene, places, trees, calm }) {
  const updates = [];
  const every = fn => updates.push(fn);
  const blob = new THREE.IcosahedronGeometry(1, 1);

  // Clouds drift around, some of them below the island
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffd9c4, roughness: 1, flatShading: true, transparent: true, opacity: 0.85, emissive: 0xc9707a, emissiveIntensity: 0.25 });
  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group(), low = i % 3 === 0;
    for (let k = 0; k < 5; k++) mesh(g, blob, cloudMat, (k - 2) * 2.2, between(-0.4, 0.6), between(-1, 1)).scale.set(between(1.6, 2.8), between(0.9, 1.5), between(1.3, 2));
    const r = between(42, 85), y = low ? between(-16, -7) : between(11, 27), speed = between(0.006, 0.014);
    let a = i / 12 * TAU;
    every(dt => { a += dt * speed; g.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.rotation.y = -a + Math.PI / 2; });
    scene.add(g);
  }

  // Small neighbour islands with lit windows
  for (const [a, r, y, s] of [[3.9, 62, 3, 1], [5.3, 74, 9, 1.3], [2.6, 58, -5, 0.8], [0.4, 66, -2, 0.9]]) {
    const g = new THREE.Group(); g.scale.setScalar(s); scene.add(g);
    mesh(g, new THREE.CylinderGeometry(5, 4.4, 1, 14), lit(0x8a8a55));
    mesh(g, new THREE.ConeGeometry(4.4, 7, 9), lit(0x5a3d55), 0, -4).rotation.x = Math.PI;
    mesh(g, box(2, 2, 2), lit(0xe8c9a4), 0.8, 1.5); mesh(g, new THREE.ConeGeometry(1.8, 1.4, 4), lit(0x8c3f4a), 0.8, 3.2).rotation.y = Math.PI / 4;
    mesh(g, box(0.5, 0.6, 0.06), lit(0xffd479, 1.2), 0.8, 1.6, 1.02);
    mesh(g, new THREE.CylinderGeometry(0.15, 0.2, 1.2, 5), lit(0x7d4f3d), -2, 1); mesh(g, blob, lit(0xe09a52), -2, 2.3);
    every((dt, t) => g.position.set(Math.cos(a) * r, y + Math.sin(t * 0.3 + a) * 0.8, Math.sin(a) * r));
  }

  // A small train on a floating track
  const R = 28.5, H = 0.6, rail = lit(0x5a3d55), windowMat = lit(0xffd479, 1.3);
  mesh(scene, new THREE.TorusGeometry(R, 0.12, 5, 96), rail, 0, H).rotation.x = Math.PI / 2;
  mesh(scene, new THREE.TorusGeometry(R + 0.9, 0.12, 5, 96), rail, 0, H).rotation.x = Math.PI / 2;
  const sleepers = new THREE.InstancedMesh(box(1.5, 0.1, 0.3), lit(0x7d4f3d), 90), mover = new THREE.Object3D();
  for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; mover.position.set(Math.cos(a) * (R + 0.45), H - 0.15, Math.sin(a) * (R + 0.45)); mover.rotation.set(0, -a, 0); mover.updateMatrix(); sleepers.setMatrixAt(i, mover.matrix); }
  scene.add(sleepers);
  const cars = [0xd9654a, 0xe8a552, 0xe8a552, 0x7d9a6a].map((color, i) => {
    const g = new THREE.Group(); scene.add(g);
    mesh(g, box(1.5, 1.3, 2.7), lit(color), 0, 1.05); mesh(g, box(1.6, 0.18, 2.8), lit(0x8c3f4a), 0, 1.8);
    for (const x of [-0.77, 0.77]) for (const z of [-0.75, 0, 0.75]) mesh(g, box(0.04, 0.45, 0.45), windowMat, x, 1.2, z);
    if (i === 0) mesh(g, new THREE.SphereGeometry(0.2, 8, 6), lit(0xfff2c4, 2), 0, 0.95, 1.4);
    return g;
  });
  // It slows down and waits at the front of the island once per lap.
  let along = 2.6, speed = 0.15, wait = 0;
  every(dt => {
    const toStop = ((Math.PI / 2 - along) % TAU + TAU) % TAU;
    if (wait > 0) { wait -= dt; speed = 0; if (wait <= 0) along += 0.012; }
    else { speed += ((toStop < 0.5 ? 0.03 + toStop * 0.24 : 0.15) - speed) * Math.min(1, dt * 1.5); if (toStop < 0.01) wait = 5; }
    along += speed * dt;
    cars.forEach((g, i) => { const a = along - i * 0.103; g.position.set(Math.cos(a) * (R + 0.45), H - 0.1, Math.sin(a) * (R + 0.45)); g.rotation.y = -a; });
  });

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

  // A hot-air balloon far away
  const balloon = new THREE.Group(); scene.add(balloon);
  mesh(balloon, new THREE.SphereGeometry(3, 10, 8), lit(0xd9654a, 0.15), 0, 4); mesh(balloon, new THREE.CylinderGeometry(3.03, 2.9, 0.8, 10), lit(0xffe0b0), 0, 3.8); mesh(balloon, box(1.2, 0.9, 1.2), lit(0x7d4f3d), 0, -0.6);
  every((dt, t) => balloon.position.set(Math.cos(t * 0.012 + 4) * 52, 17 + Math.sin(t * 0.25) * 1.5, Math.sin(t * 0.012 + 4) * 52));

  // Trees sway and drop leaves
  for (const [i, m] of trees.entries()) every((dt, t) => { m.rotation.z = Math.sin(t * 0.9 + i) * 0.05; m.rotation.x = Math.cos(t * 0.7 + i * 2) * 0.04; });
  const LEAVES = 70, leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.14), new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 1 }), LEAVES);
  leaves.frustumCulled = false; scene.add(leaves);
  const fall = Array.from({ length: LEAVES }, (_, i) => { leaves.setColorAt(i, new THREE.Color([0xe09a52, 0xc96a4a, 0xf0c060][i % 3])); return { p: new THREE.Vector3(0, -9, 0), s: Math.random() * 9, first: true }; });
  every((dt, t) => {
    fall.forEach((l, i) => {
      if (l.p.y < 0.08) { const tree = trees[Math.floor(Math.random() * trees.length)].position; l.p.set(tree.x + between(-1, 1), tree.y + (l.first ? between(-tree.y, 1) : 0.6), tree.z + between(-1, 1)); l.first = false; }
      l.p.y -= dt * 0.55; l.p.x += (0.45 + Math.sin(t * 1.3 + l.s) * 0.7) * dt; l.p.z += Math.cos(t + l.s) * 0.5 * dt;
      mover.position.copy(l.p); mover.rotation.set(t * 1.5 + l.s, l.s, t + l.s); mover.updateMatrix(); leaves.setMatrixAt(i, mover.matrix);
    });
    leaves.instanceMatrix.needsUpdate = true;
  });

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
  const fire = new THREE.PointLight(0xff9040, 12, 11, 1.8); fire.position.copy(places.guest.group.localToWorld(new THREE.Vector3(1.5, 1.2, -1)));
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
