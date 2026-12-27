// The island's buildings and plants: a lighthouse in the middle, and a nipa-roofed place for each role.
import * as THREE from 'three';

export const mat = (color, glow = 0) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, emissive: glow ? color : 0, emissiveIntensity: glow });
export const G = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl: (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n),
  cone: (r, h, n = 8) => new THREE.ConeGeometry(r, h, n), ball: (r, n = 1) => new THREE.IcosahedronGeometry(r, n),
};
export function add(parent, geo, material, x = 0, y = 0, z = 0, ry = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
const M = { stone: mat(0xc9a98a), dark: mat(0x4f3a48), wood: mat(0x7d4f3d), bamboo: mat(0xc9a75c), nipa: mat(0xa8804a), nipaDark: mat(0x80603a), weave: mat(0xdcbb84), pale: mat(0xf5ead6), red: mat(0xc8453c), capiz: mat(0xffe2a6, 0.75) };
export const materials = M;

const starShape = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.42 : 1; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }));
const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.24, bevelEnabled: false }).translate(0, 0, -0.12);
/** A parol, the Filipino star lantern: a star in a ring, with two tails. Returns the star, so its light can change. */
export function parol(parent, size, material, x, y, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(size); parent.add(g);
  add(g, new THREE.TorusGeometry(1.06, 0.07, 5, 24), M.bamboo);
  for (const s of [-1, 1]) { const tail = add(g, G.cone(0.2, 0.75, 6), s < 0 ? M.red : M.pale, s * 0.68, -1.3); tail.rotation.z = -s * 0.25; }
  return add(g, starGeo, material);
}

/** A steep roof of nipa palm leaves, in two layers. */
function roof(g, w, d, h, x, y, z) {
  for (const [k, m, up] of [[1, M.nipa, 0], [0.62, M.nipaDark, h * 0.42]]) { const r = add(g, G.cone(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4), m, x, y + up + h * 0.38 * (k === 1 ? 1.32 : 1), z); r.scale.set(w * k, h * (k === 1 ? 1 : 0.75), d * k); }
}
const post = (g, x, z, h, r = 0.09) => add(g, G.cyl(r, r, h, 6), M.bamboo, x, h / 2, z);

export function buildLighthouse(scene) {
  const g = new THREE.Group(); scene.add(g);
  add(g, G.cyl(2.3, 2.6, 0.9, 12), M.stone, 0, 0.55);
  // Bands narrow as they rise.
  for (let i = 0; i < 5; i++) { const at = k => 1.75 - k * 0.13; add(g, G.cyl(at(i + 1), at(i), 1.8, 12), i % 2 ? M.red : M.pale, 0, 1.9 + i * 1.8); }
  add(g, G.box(0.9, 1.5, 0.2), M.wood, 0, 1.7, 1.72);
  for (const y of [4.6, 8.2]) for (const ry of [0, Math.PI]) { const w = new THREE.Group(); w.rotation.y = ry; g.add(w); add(w, G.box(0.5, 0.7, 0.2), M.capiz, 0, y, y < 5 ? 1.5 : 1.24); }
  add(g, G.cyl(1.75, 1.45, 0.35, 12), M.stone, 0, 10.15);
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; add(g, G.cyl(0.04, 0.04, 0.6, 4), M.dark, Math.cos(a) * 1.6, 10.6, Math.sin(a) * 1.6); }
  const rail = add(g, new THREE.TorusGeometry(1.6, 0.05, 4, 24), M.dark, 0, 10.9); rail.rotation.x = Math.PI / 2;
  add(g, G.cyl(0.8, 0.8, 1.5, 10), mat(0xffe7a8, 1.3), 0, 11.1);
  add(g, G.cone(1.35, 1.1, 10), M.red, 0, 12.4);
  const star = mat(0xffc04a, 1.1); parol(g, 0.95, star, 0, 14.3, 0);
  // The light: two soft cones that turn together.
  const beam = new THREE.Group(); beam.position.y = 11.2; g.add(beam);
  const ray = new THREE.ConeGeometry(1.7, 15, 20, 1, true).translate(0, -7.5, 0).rotateX(-Math.PI / 2);
  const light = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float k; void main(){ k = clamp(position.z / 15., 0., 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying float k; void main(){ gl_FragColor = vec4(1., .82, .5, .2 * (1. - k)); }' });
  const cone = new THREE.Mesh(ray, light); cone.rotation.x = 0.42; beam.add(cone);
  return { beam };
}

/** What stands in each place. Everything keeps to the back half, so it never hides the helpers. */
export const PROPS = {
  researcher(g, tint) {
    for (const x of [-1.7, 0, 1.7]) { add(g, G.box(1.5, 2.6, 0.7), M.wood, x, 1.4, -2.3); for (let r = 0; r < 3; r++) for (let b = 0; b < 4; b++) add(g, G.box(0.22, 0.55, 0.4), [tint, M.pale, M.red][(r + b) % 3], x - 0.48 + b * 0.32, 0.65 + r * 0.8, -1.93); }
    for (const x of [-2.7, 2.7]) for (const z of [-3, -1.1]) post(g, x, z, 3.2);
    roof(g, 6.6, 3.4, 1.7, 0, 3.1, -2.1);
  },
  builder(g, tint, glow) {
    add(g, G.box(2.6, 2.4, 1.8), M.dark, -0.8, 1.3, -2.1); add(g, G.box(1.3, 0.9, 0.2), glow, -0.8, 0.9, -1.15); add(g, G.cyl(0.4, 0.5, 2.4), M.dark, -0.8, 3.6, -2.3);
    add(g, G.cyl(0.35, 0.5, 0.7), M.wood, 1.9, 0.5, -1.3); add(g, G.box(1.3, 0.4, 0.6), M.dark, 1.9, 1.05, -1.3);
    for (const x of [0.9, 3]) for (const z of [-2.7, -0.7]) post(g, x, z, 2.9);
    roof(g, 2.9, 2.9, 1.3, 1.95, 2.8, -1.7);
  },
  writer(g, tint, glow) {
    add(g, G.box(4, 2.4, 0.15), M.weave, 0, 1.4, -3); for (const x of [-1.2, 1.2]) add(g, G.box(0.9, 1, 0.1), M.capiz, x, 1.9, -2.9);
    add(g, G.box(2.8, 0.2, 1.1), M.wood, 0, 1.2, -1.9); for (const x of [-1.2, 1.2]) add(g, G.box(0.2, 1.1, 0.9), M.wood, x, 0.6, -1.9);
    add(g, G.box(0.9, 0.04, 0.7), M.pale, -0.3, 1.33, -1.8, 0.2); add(g, G.box(0.5, 0.3, 0.4), tint, 0.6, 1.45, -2); add(g, G.ball(0.2), glow, 1.15, 1.5, -1.8);
    for (const x of [-2.1, 2.1]) for (const z of [-3, -1.2]) post(g, x, z, 2.8);
    roof(g, 5.4, 3.2, 1.8, 0, 2.7, -2.2);
  },
  formatter(g, tint, glow) {
    for (const x of [-1, 1]) add(g, G.box(0.3, 3, 0.5), M.wood, x, 1.6, -2); add(g, G.box(2.6, 0.4, 0.8), M.wood, 0, 3, -2); add(g, G.cyl(0.14, 0.14, 1.2), M.dark, 0, 2.4, -2);
    add(g, G.box(1.5, 0.25, 1), M.dark, 0, 1.75, -2); add(g, G.box(1.7, 0.7, 1.3), tint, 0, 0.5, -2); add(g, G.box(1, 0.06, 0.8), glow, 0, 0.9, -2);
    // Printed pages hung up to dry
    for (const s of [-1, 1]) { post(g, s * 3, -1.7, 2.6); const line = add(g, G.cyl(0.02, 0.02, 1.9, 4), M.dark, s * 2.05, 2.4, -1.75); line.rotation.z = Math.PI / 2; for (const x of [1.55, 2.05, 2.55]) add(g, G.box(0.4, 0.55, 0.03), M.pale, s * x, 2.1, -1.75); }
  },
  evaluator(g, tint, glow) {
    for (const x of [-0.9, 0.9]) for (const z of [-3, -1.4]) post(g, x, z, 6.6, 0.12);
    for (const y of [1.6, 3.2]) for (const s of [-1, 1]) { const b = add(g, G.cyl(0.06, 0.06, 2.3, 5), M.bamboo, 0, y, -1.4); b.rotation.z = s * 0.9; }
    add(g, G.box(2.6, 0.2, 2.4), M.wood, 0, 4.7, -2.2); for (const z of [-3.3, -1.1]) add(g, G.box(2.6, 0.7, 0.1), M.weave, 0, 5.1, z); for (const x of [-1.25, 1.25]) add(g, G.box(0.1, 0.7, 2.2), M.weave, x, 5.1, -2.2);
    add(g, G.ball(0.4), glow, 0, 5.8, -2.2); add(g, G.box(0.6, 0.9, 0.05), tint, 0, 4.3, -1);
    for (const x of [1.4, 1.9]) add(g, G.cyl(0.05, 0.05, 4.8, 5), M.bamboo, x, 2.4, -1.9); for (let i = 0; i < 7; i++) add(g, G.box(0.5, 0.06, 0.06), M.bamboo, 1.65, 0.6 + i * 0.6, -1.9);
    roof(g, 3.4, 3.2, 1.6, 0, 6.5, -2.2);
  },
  guest(g, tint) {
    kubo(g, -1, -2.2, tint);
    for (let k = 0; k < 4; k++) add(g, G.cyl(0.1, 0.1, 1, 5), M.wood, 1.9, 0.25, -1, k * 0.8).rotation.z = 1.4; add(g, G.cone(0.32, 0.8, 6), mat(0xffa040, 1), 1.9, 0.65, -1);
  },
};

/** A bahay kubo: a woven house on stilts. */
export function kubo(g, x = 0, z = 0, trim = M.wood) {
  for (const sx of [-1.05, 1.05]) for (const sz of [-0.8, 0.8]) add(g, G.cyl(0.09, 0.09, 1, 6), M.bamboo, x + sx, 0.5, z + sz);
  add(g, G.box(2.7, 0.15, 2.1), M.bamboo, x, 1, z); add(g, G.box(2.3, 1.5, 1.7), M.weave, x, 1.8, z);
  add(g, G.box(0.6, 1.1, 0.08), trim, x - 0.55, 1.62, z + 0.86); add(g, G.box(0.7, 0.6, 0.08), M.capiz, x + 0.5, 1.9, z + 0.86);
  for (let i = 0; i < 3; i++) add(g, G.box(0.7, 0.08, 0.2), M.bamboo, x - 0.55, 0.25 + i * 0.3, z + 1.55 - i * 0.22);
  roof(g, 3.5, 2.9, 1.7, x, 2.4, z);
}

// One crown shape shared by every coconut palm: arching leaves that taper to a point.
const crownGeo = (() => {
  const p = [], N = 9, S = 5;
  for (let f = 0; f < N; f++) {
    const a = f / N * 6.283 + (f % 2) * 0.12, len = 2 + (f % 3) * 0.2, c = Math.cos(a), s = Math.sin(a);
    const at = (k, side) => { const r = len * k, w = side * 0.3 * Math.sin(Math.PI * Math.min(0.96, k * 0.85 + 0.12)), y = 0.55 * Math.sin(k * 2.2) - 1.15 * k * k - Math.abs(side) * 0.1; return [c * r - s * w, y, s * r + c * w]; };
    for (let i = 0; i < S; i++) for (const side of [-1, 1]) { const m0 = at(i / S, 0), m1 = at((i + 1) / S, 0), e0 = at(i / S, side), e1 = at((i + 1) / S, side); p.push(...m0, ...e0, ...m1, ...m1, ...e0, ...e1); }
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
  return g;
})();
const leaf = [0x5f8f4a, 0x4f7f4c, 0x7a9a4a].map(c => { const m = mat(c); m.side = THREE.DoubleSide; return m; });
/** A leaning coconut palm. Returns the crown, which sways. */
export function palm(parent, x, z, size, lean, kind = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = lean; g.scale.setScalar(size); parent.add(g);
  for (let i = 0; i < 4; i++) { const t = add(g, G.cyl(0.13 - i * 0.012, 0.16 - i * 0.012, 0.95, 6), M.wood, 0.1 + i * i * 0.07, 0.42 + i * 0.85, 0); t.rotation.z = -0.1 - i * 0.1; }
  const crown = new THREE.Group(); crown.position.set(1, 3.4, 0); g.add(crown);
  add(crown, crownGeo, leaf[kind % 3]); for (let i = 0; i < 3; i++) add(crown, G.ball(0.15, 0), M.wood, Math.cos(i * 2.1) * 0.2, -0.12, Math.sin(i * 2.1) * 0.2);
  return crown;
}
