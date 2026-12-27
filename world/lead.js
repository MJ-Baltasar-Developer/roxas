// Silim, the lead: an original character with two looks. Off duty he sits by the bay with a cup of taho; on duty he puts on his salakot, a woven hat, and gears up.
import * as THREE from 'three';

const mat = (color, glow = 0) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, emissive: glow ? color : 0, emissiveIntensity: glow });
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
const ball = (r, n = 2) => new THREE.IcosahedronGeometry(r, n), ring = (r, t) => new THREE.TorusGeometry(r, t, 6, 18);

export function createLead() {
  const g = new THREE.Group(), casual = [], duty = [], lantern = [];
  const skin = mat(0xc98f66), hair = mat(0x2b2226), brow = mat(0x3a2a26), straw = mat(0xd9b36a), ink = mat(0x2a2030), white = mat(0xf3e6d0);
  const teal = mat(0x1f6f78), deep = mat(0x174e57), plum = mat(0x6a3c5c), slate = mat(0x4a4f63), orange = mat(0xe8803a), brass = mat(0xd9a441, 0.2), tofu = mat(0xfff6e2), syrup = mat(0xa8622c), pearl = mat(0x5a2f22), cup = mat(0xdfeef0), glow = mat(0xffe29a, 1.6);
  const put = (parent, geo, m, x = 0, y = 0, z = 0, set) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); set?.push(o); return o;
  };
  const pivot = (parent, x, y, z = 0) => { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; };

  const legs = [-1, 1].map(s => {
    const p = pivot(g, s * 0.16, 0.74);
    put(p, cyl(0.15, 0.17, 0.32), slate, 0, -0.14, 0); put(p, cyl(0.16, 0.1, 0.28), slate, 0, -0.42, 0); // loose joggers, tight at the ankle
    put(p, box(0.07, 0.17, 0.17), deep, s * 0.15, -0.2, 0); put(p, cyl(0.165, 0.16, 0.05), brass, 0, -0.3, 0, duty);
    put(p, box(0.23, 0.08, 0.4), white, 0, -0.7, 0.05); put(p, box(0.21, 0.13, 0.34), orange, 0, -0.6, 0.03); put(p, box(0.1, 0.05, 0.12), white, 0, -0.53, 0.13);
    return p;
  });
  const flat = o => { o.scale.z = 0.68; return o; };
  flat(put(g, cyl(0.36, 0.28, 0.6), plum, 0, 1.06)); flat(put(g, cyl(0.3, 0.31, 0.08), ink, 0, 0.76)); put(g, box(0.1, 0.07, 0.04), brass, 0, 0.76, 0.21);
  // Off duty: an open cropped bomber jacket, a slanted bag strap, and a small clock on a cord.
  for (const s of [-1, 1]) {
    put(g, box(0.2, 0.46, 0.5), teal, s * 0.27, 1.13, 0, casual); put(g, box(0.05, 0.46, 0.04), orange, s * 0.16, 1.13, 0.25, casual); put(g, box(0.21, 0.08, 0.51), deep, s * 0.27, 0.9, 0, casual);
  }
  put(g, box(0.62, 0.46, 0.08), teal, 0, 1.13, -0.23, casual); put(g, box(0.62, 0.08, 0.09), deep, 0, 0.9, -0.23, casual);
  const collar = put(g, ring(0.23, 0.06), deep, 0, 1.37, -0.03, casual); collar.rotation.x = Math.PI / 2 - 0.2;
  put(g, cyl(0.055, 0.055, 0.02, 14), brass, 0, 1.13, 0.26, casual).rotation.x = Math.PI / 2;
  // On duty: a sleeveless vest that is longer on one side, crossed straps, and belt pouches.
  flat(put(g, cyl(0.38, 0.33, 0.56), deep, 0, 1.1, 0, duty)); put(g, box(0.05, 0.56, 0.03), orange, 0.08, 1.1, 0.25, duty);
  put(g, box(0.3, 0.52, 0.05), teal, -0.17, 0.6, -0.2, duty).rotation.x = 0.12; put(g, box(0.24, 0.26, 0.05), teal, 0.18, 0.7, -0.2, duty).rotation.x = 0.12;
  const strap = put(g, box(0.09, 0.72, 0.03), brass, 0, 1.12, 0.265, duty); strap.rotation.z = 0.75;
  put(g, cyl(0.25, 0.3, 0.16), orange, 0, 1.4, 0, duty).scale.z = 0.8;
  for (const x of [-0.27, 0.27]) put(g, box(0.13, 0.15, 0.12), brass, x, 0.72, 0.14, duty);

  // Arms are shared, so both looks move the same way.
  const arms = [-1, 1].map(s => {
    const p = pivot(g, s * 0.36, 1.3, 0.02);
    const up = put(p, cyl(0.12, 0.13, 0.42), teal, s * 0.06, -0.2, 0, casual), bare = put(p, cyl(0.09, 0.08, 0.42), skin, s * 0.06, -0.2, 0, duty);
    up.rotation.z = bare.rotation.z = s * 0.14;
    put(p, cyl(0.12, 0.12, 0.07), orange, s * 0.09, -0.42, 0, casual); put(p, cyl(0.1, 0.11, 0.2), ink, s * 0.085, -0.38, 0, duty); put(p, cyl(0.115, 0.115, 0.04), brass, s * 0.075, -0.3, 0, duty);
    put(p, ball(0.1, 1), skin, s * 0.1, -0.52, 0, casual); put(p, ball(0.1, 1), ink, s * 0.1, -0.52, 0, duty);
    if (s < 0) put(p, box(0.25, 0.1, 0.27), teal, -0.02, 0.02, 0, duty).rotation.z = 0.25; // one shoulder guard
    return p;
  });
  const treat = pivot(arms[1], 0.1, -0.6, 0.04); casual.push(treat);
  put(treat, cyl(0.125, 0.09, 0.26, 10), cup, 0, 0.13); put(treat, cyl(0.115, 0.115, 0.05, 10), tofu, 0, 0.26); put(treat, cyl(0.085, 0.085, 0.02, 10), syrup, 0.01, 0.29); for (let i = 0; i < 4; i++) put(treat, ball(0.026, 0), pearl, Math.cos(i * 1.7) * 0.055, 0.305, Math.sin(i * 1.7) * 0.055);
  const lamp = pivot(arms[1], 0.1, -0.62, 0.06); lantern.push(lamp);
  put(lamp, ring(0.09, 0.02), brass, 0, -0.03); put(lamp, cyl(0.06, 0.13, 0.08, 6), brass, 0, -0.16); put(lamp, cyl(0.11, 0.11, 0.2, 6), glow, 0, -0.3); put(lamp, cyl(0.14, 0.14, 0.05, 6), brass, 0, -0.42);

  // Head: short dark hair, swept to one side. The salakot goes on for work.
  const head = pivot(g, 0, 1.76);
  put(head, ball(0.33), skin); put(head, ball(0.345), hair, 0, 0.07, -0.07);
  for (const s of [-1, 1]) {
    put(head, ball(0.045, 1), ink, s * 0.12, 0, 0.3).castShadow = false; put(head, ball(0.014, 0), white, s * 0.12 + 0.015, 0.02, 0.343).castShadow = false;
    put(head, box(0.13, 0.036, 0.03), brow, s * 0.125, 0.095, 0.305).rotation.z = s * 0.2; put(head, ball(0.06, 1), skin, s * 0.33, -0.02, 0.02);
  }
  put(head, box(0.09, 0.018, 0.02), brow, 0.01, -0.13, 0.3); put(head, box(0.05, 0.02, 0.03), white, 0.16, -0.06, 0.29).rotation.z = 0.5; // a small plaster on one cheek
  for (const [x, y, z, r, sx] of [[-0.17, 0.24, 0.19, 0.12, 1.2], [0.01, 0.28, 0.2, 0.13, 1.3], [0.18, 0.23, 0.17, 0.11, 1.1], [-0.05, 0.36, 0, 0.17, 1.5], [0.12, 0.33, -0.12, 0.16, 1.2]]) { const o = put(head, ball(r, 1), hair, x, y, z); o.scale.set(sx, 0.75, 1); o.rotation.z = -0.25; }
  const hat = pivot(head, 0, 0.27, -0.02); hat.rotation.x = -0.12; duty.push(hat);
  put(hat, new THREE.ConeGeometry(0.68, 0.42, 16), straw, 0, 0.2); put(hat, cyl(0.4, 0.5, 0.08, 16), orange, 0, 0.14); put(hat, ball(0.07, 1), brass, 0, 0.42);

  // For the night: a small blanket, and the lantern turned low beside him.
  const night = [], ember = mat(0xffb55c, 0.5), eyes = head.children.filter(o => o.material === ink && o.geometry.type === 'IcosahedronGeometry');
  const outer = new THREE.Group(); outer.add(g);
  const cover = put(g, ball(0.5), plum, 0, 0.72, 0, night); cover.scale.set(0.95, 1.15, 0.8); const edge = put(g, cyl(0.44, 0.45, 0.08), orange, 0, 1.06, 0, night); edge.scale.z = 0.84;
  const low = pivot(outer, 1.5, 0, 0.1); night.push(low);
  put(low, cyl(0.14, 0.14, 0.05, 6), brass, 0, 0.03); put(low, cyl(0.11, 0.11, 0.2, 6), ember, 0, 0.15); put(low, cyl(0.06, 0.13, 0.08, 6), brass, 0, 0.29); put(low, ring(0.09, 0.02), brass, 0, 0.4);
  let nap = 0;
  let onDuty = null;
  /** Dresses for the moment. Returns true when the look changed. */
  function wear(working, helpers) {
    for (const o of lantern) o.visible = working && helpers;
    if (working === onDuty) return false;
    const first = onDuty === null; onDuty = working;
    for (const o of casual) o.visible = !working;
    for (const o of duty) o.visible = working;
    return !first;
  }
  function move(t, moving, busy, calm, asleep = false) {
    const down = asleep && !busy && !moving; nap = calm ? +down : nap + (down - nap) * 0.07;
    g.rotation.z = nap * Math.PI / 2; g.position.set(nap * 0.95, nap * 0.34, nap * -0.55);
    for (const o of night) o.visible = down; for (const o of eyes) o.scale.y = down ? 0.18 : 1;
    treat.visible = !down && !onDuty;
    const quiet = calm ? 0 : 1, sitting = !busy && !moving;
    legs.forEach((p, i) => { p.rotation.x = moving ? quiet * Math.sin(t * 9 + i * Math.PI) * 0.6 : sitting ? -1.2 + quiet * Math.sin(t * 1.3 + i * 2) * 0.13 : 0; });
    arms[1].rotation.z = 0; treat.rotation.x = 0;
    head.rotation.y = quiet * (busy ? 0 : Math.sin(t * 0.5) * 0.3); head.rotation.z = quiet * Math.sin(t * 0.8) * 0.04;
    if (!sitting) return;
    if (down) { // curled up on his side, breathing slowly
      const breath = quiet * Math.sin(t * 1.1);
      legs[0].rotation.x = -0.95; legs[1].rotation.x = -0.8; arms[0].rotation.x = -0.9; arms[1].rotation.x = -0.7; head.rotation.y = 0; head.rotation.z = 0;
      cover.scale.set(0.95 + breath * 0.02, 1.15, 0.8 + breath * 0.03); ember.emissiveIntensity = 0.5 + breath * 0.12;
      return;
    }
    // Resting: one hand on the ground, the other brings the taho up now and then, while he looks out and thinks.
    const bite = quiet * Math.max(0, Math.sin(t * 0.45)) ** 3;
    arms[0].rotation.x = 0.35; arms[1].rotation.x = -1 - bite * 0.75; arms[1].rotation.z = -0.15 - bite * 0.55; treat.rotation.x = -arms[1].rotation.x;
  }
  wear(false, false); for (const o of night) o.visible = false;
  return { g: outer, arms, wear, move, hip: 0.74 };
}
