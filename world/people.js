// Gives everyone an original look of their own, chosen from their id: hooded figures for Roxas's helpers, people for visitors. The same agent keeps its look; a new one looks different.
import * as THREE from 'three';

const GRAY = new THREE.Color(0x77727f);
const SKIN = [0xf3cdb0, 0xe3b08c, 0xc98f66, 0xa9714b, 0x7f5237, 0x5b3a29], HAIR = [0x2a2024, 0x4a2f27, 0x7a4a2c, 0xa8693a, 0xd9b070, 0x9aa0a8, 0xb5523c, 0x3f6f78, 0x8a5a8c];
const CLOTH = [0x3f4a63, 0x6b4030, 0x4d6650, 0x7a4668, 0xc9a24a, 0xe8d8bd, 0x2f5f66, 0xa84e44, 0x55505c], DARK = [0x34303f, 0x4a4f63, 0x5a4636, 0x3b4b45, 0x6a5f55];
const EYES = [0xfff2c4, 0xc4f0ff, 0xd4ffc4, 0xffd0e0, 0xffc890];
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, n = 1) => new THREE.IcosahedronGeometry(r, n), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n), ring = (r, t) => new THREE.TorusGeometry(r, t, 5, 16);

export const LOOKS = {
  hair: ['crop', 'bun', 'long', 'curls', 'ponytail', 'bob', 'scarf', 'bald', 'braids', 'quiff'],
  top: ['sweater', 'coat', 'hoodie', 'poncho', 'vest', 'dungarees'], legs: ['trousers', 'skirt', 'shorts'], extra: ['none', 'glasses', 'beard', 'neckerchief', 'bag', 'earrings'],
  hood: ['short', 'tall', 'drooping', 'round', 'eared'], mark: ['hem', 'stripes', 'patches', 'sash', 'stars'], mantle: ['none', 'cape', 'collar', 'scarf'],
};
/** The choices behind a look, without drawing it. */
export function pickLook(id) {
  let h = 2166136261; for (const c of String(id)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  const rand = () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = l => l[Math.floor(rand() * l.length)];
  return { hair: pick(LOOKS.hair), top: pick(LOOKS.top), legs: pick(LOOKS.legs), extra: pick(LOOKS.extra), skin: pick(SKIN), hairColor: pick(HAIR), accent: pick(CLOTH), dark: pick(DARK), shoe: pick(CLOTH), tall: 0.9 + rand() * 0.24, wide: 0.92 + rand() * 0.2,
    hood: pick(LOOKS.hood), mark: pick(LOOKS.mark), mantle: pick(LOOKS.mantle), eyes: pick(EYES) };
}

/** One tool for each kind of work, so a role is clear whatever its owner looks like. */
function giveTool(role, { put, pivot, arm, body, main, dark, metal, pale, ink, accent, back }) {
  const hand = pivot(arm, 0.07, -0.5, 0.06);
  ({
    builder() { put(hand, cyl(0.025, 0.025, 0.4, 6), dark, 0, 0, 0.1).rotation.x = Math.PI / 2; put(hand, box(0.1, 0.22, 0.1), metal, 0, 0, 0.3); },
    researcher() { put(hand, box(0.26, 0.05, 0.32), main, 0, 0, 0.12); put(hand, box(0.23, 0.052, 0.29), pale, 0.012, 0.008, 0.12); },
    writer() { put(hand, cyl(0.028, 0.028, 0.36, 6), metal, 0, 0, 0.08).rotation.x = 1.1; put(hand, cone(0.03, 0.08, 6), ink, 0, -0.09, 0.27).rotation.x = 2; },
    formatter() { put(hand, box(0.36, 0.05, 0.07), metal, 0, 0, 0.12); },
    evaluator() { put(hand, cyl(0.022, 0.022, 0.22, 6), dark, 0, 0, 0.06).rotation.x = Math.PI / 2; put(hand, ring(0.11, 0.022), metal, 0, 0, 0.28).rotation.x = Math.PI / 2; },
    scout() { put(hand, box(0.32, 0.012, 0.26), pale, 0, 0, 0.12); put(body, box(0.36, 0.42, 0.2), dark, 0, 0.98, back); put(body, cyl(0.08, 0.08, 0.44, 8), accent, 0, 1.24, back).rotation.z = Math.PI / 2; },
  })[role]?.();
}

export function createPerson(id, role, color) {
  const look = pickLook(id), g = new THREE.Group(), body = new THREE.Group(), mats = [];
  g.add(body); body.scale.set(look.wide, look.tall, look.wide);
  const mat = (c, own = false) => { const m = new THREE.MeshStandardMaterial({ color: GRAY, roughness: 0.85, flatShading: true }); mats.push([m, new THREE.Color(c), own]); return m; };
  const main = mat(color, true), skin = mat(look.skin), hair = mat(look.hairColor), accent = mat(look.accent), dark = mat(look.dark), shoe = mat(look.shoe), ink = mat(0x2a2030), metal = mat(0xd9a441), pale = mat(0xf3e6d0);
  const put = (parent, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const pivot = (parent, x, y, z = 0) => { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; };
  const flat = (o, z = 0.72) => { o.scale.z = z; return o; };

  const legs = [-1, 1].map(s => {
    const p = pivot(body, s * 0.14, 0.62), short = look.legs !== 'trousers';
    put(p, cyl(0.1, 0.09, 0.5), short ? skin : dark, 0, -0.26); if (look.legs === 'shorts') put(p, cyl(0.14, 0.15, 0.26), dark, 0, -0.12);
    put(p, box(0.18, 0.13, 0.3), shoe, 0, -0.55, 0.05); return p;
  });
  if (look.legs === 'skirt') flat(put(body, cyl(0.27, 0.42, 0.42), dark, 0, 0.55), 0.85);
  flat(put(body, cyl(0.29, 0.28, 0.58), look.top === 'dungarees' || look.top === 'vest' ? accent : main, 0, 0.92));
  ({
    sweater() { flat(put(body, cyl(0.31, 0.31, 0.08), accent, 0, 0.68)); flat(put(body, cyl(0.315, 0.315, 0.1), accent, 0, 1), 0.73); },
    coat() { flat(put(body, cyl(0.31, 0.42, 0.62), main, 0, 0.62), 0.8); put(body, box(0.05, 0.8, 0.03), accent, 0, 0.78, 0.3).rotation.x = -0.12; },
    hoodie() { const hood = put(body, ring(0.2, 0.09), main, 0, 1.22, -0.08); hood.rotation.x = Math.PI / 2 - 0.4; put(body, box(0.3, 0.16, 0.05), accent, 0, 0.8, 0.21); },
    poncho() { flat(put(body, cone(0.56, 0.62, 10), main, 0, 1.02), 0.85); flat(put(body, cyl(0.52, 0.56, 0.06), accent, 0, 0.74), 0.85); },
    vest() { for (const s of [-1, 1]) put(body, box(0.2, 0.52, 0.44), main, s * 0.2, 0.93); put(body, box(0.5, 0.52, 0.08), main, 0, 0.93, -0.19); },
    dungarees() { put(body, box(0.34, 0.34, 0.06), main, 0, 0.92, 0.2); flat(put(body, cyl(0.3, 0.3, 0.26), main, 0, 0.7)); for (const s of [-1, 1]) put(body, box(0.06, 0.24, 0.44), main, s * 0.15, 1.12); },
  })[look.top]();
  const sleeve = look.top === 'vest' || look.top === 'dungarees' ? accent : main;
  const arms = [-1, 1].map(s => { const p = pivot(body, s * 0.34, 1.14, 0.02); put(p, cyl(0.09, 0.1, 0.42), sleeve, s * 0.04, -0.2).rotation.z = s * 0.1; put(p, ball(0.09), skin, s * 0.07, -0.46); return p; });

  const head = pivot(body, 0, 1.52);
  put(head, ball(0.32, 2), skin);
  for (const s of [-1, 1]) { put(head, ball(0.042), ink, s * 0.12, 0, 0.29).castShadow = false; put(head, box(0.1, 0.022, 0.02), look.hair === 'scarf' ? dark : hair, s * 0.12, 0.1, 0.3); }
  put(head, box(0.08, 0.016, 0.02), dark, 0, -0.12, 0.29);
  const cap = (m = hair, y = 0.05, z = -0.05) => put(head, ball(0.33, 2), m, 0, y, z);
  ({
    crop() { cap(); put(head, box(0.42, 0.09, 0.12), hair, 0, 0.23, 0.18); },
    bun() { cap(); put(head, ball(0.16), hair, 0, 0.4, -0.12); put(head, ring(0.11, 0.03), accent, 0, 0.31, -0.1).rotation.x = Math.PI / 2; },
    long() { cap(); put(head, box(0.56, 0.62, 0.16), hair, 0, -0.18, -0.24); for (const s of [-1, 1]) put(head, box(0.1, 0.5, 0.2), hair, s * 0.28, -0.1, -0.06); },
    curls() { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; put(head, ball(0.16), hair, Math.cos(a) * 0.24, 0.2 + (i % 2) * 0.08, Math.sin(a) * 0.22 - 0.05); } put(head, ball(0.24), hair, 0, 0.26, -0.04); put(head, ball(0.24), hair, 0, 0, -0.17); },
    ponytail() { cap(); const t = put(head, cone(0.13, 0.6), hair, 0, -0.06, -0.42); t.rotation.x = Math.PI - 0.35; put(head, ball(0.09), accent, 0, 0.2, -0.33); },
    bob() { cap(); flat(put(head, cyl(0.34, 0.38, 0.32, 12), hair, 0, -0.06, -0.09), 0.8); put(head, box(0.46, 0.1, 0.1), hair, 0, 0.18, 0.23); },
    scarf() { put(head, ball(0.36, 2), accent, 0, 0.05, -0.07); flat(put(head, cyl(0.2, 0.36, 0.3, 12), accent, 0, -0.32, -0.02), 0.9); },
    bald() { for (const s of [-1, 1]) put(head, ball(0.06), skin, s * 0.32, -0.01); },
    braids() { cap(); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) put(head, ball(0.085 - i * 0.008), hair, s * 0.3, -0.12 - i * 0.12, 0.03); put(head, ball(0.05), accent, s * 0.3, -0.57, 0.03); } },
    quiff() { cap(); const q = put(head, ball(0.18), hair, 0.03, 0.31, 0.15); q.scale.set(1.3, 0.9, 1); },
  })[look.hair]();
  ({
    none() {},
    glasses() { for (const s of [-1, 1]) put(head, ring(0.075, 0.014), ink, s * 0.12, 0, 0.32); put(head, box(0.08, 0.016, 0.016), ink, 0, 0.01, 0.33); },
    beard() { put(head, ball(0.2), look.hair === 'scarf' ? dark : hair, 0, -0.2, 0.13).scale.set(1.15, 0.7, 0.9); },
    neckerchief() { put(body, cone(0.2, 0.24, 4), accent, 0, 1.14, 0.2).rotation.x = Math.PI; },
    bag() { const b = put(body, box(0.07, 0.7, 0.03), dark, 0, 0.95, 0.235); b.rotation.z = 0.7; put(body, box(0.26, 0.24, 0.12), dark, -0.34, 0.62, 0.06); },
    earrings() { for (const s of [-1, 1]) put(head, ball(0.035), metal, s * 0.33, -0.12, 0.03); },
  })[look.extra]();

  giveTool(role, { put, pivot, arm: arms[1], body, main, dark, metal, pale, ink, accent, back: -0.3 });

  return {
    g, arms, look,
    paint(own, pulse) { for (const [m, c, lit] of mats) { m.color.lerpColors(GRAY, c, own); if (lit) { m.emissive.copy(c); m.emissiveIntensity = own * 0.12 + pulse * 0.35; } } },
    stride(t, moving, calm) { legs.forEach((p, i) => { p.rotation.x = moving && !calm ? Math.sin(t * 9 + i * Math.PI) * 0.6 : 0; }); },
  };
}

export function createHooded(id, role, color) {
  const look = pickLook(id), g = new THREE.Group(), body = new THREE.Group(), mats = [];
  g.add(body); body.scale.set(look.wide, look.tall, look.wide);
  const mat = (c, own = false) => { const m = new THREE.MeshStandardMaterial({ color: GRAY, roughness: 0.85, flatShading: true }); mats.push([m, new THREE.Color(c), own]); return m; };
  const main = mat(color, true), accent = mat(look.accent), dark = mat(look.dark), ink = mat(0x2a2030), metal = mat(0xd9a441), pale = mat(0xf3e6d0);
  const face = new THREE.MeshStandardMaterial({ color: 0x3c3346, roughness: 0.9, flatShading: true }), eye = new THREE.MeshBasicMaterial({ color: look.eyes });
  const put = (parent, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const pivot = (parent, x, y, z = 0) => { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; };
  const at = y => 0.62 * (1 - y / 1.55); // how wide the robe is at a height
  const band = (y, h, m) => put(body, cyl(at(y + h) + 0.015, at(y) + 0.015, h, 9), m, 0, y + h / 2);

  put(body, cone(0.62, 1.55, 9), main, 0, 0.78);
  put(body, ball(0.4), main, 0, 1.62); put(body, ball(0.29), face, 0, 1.6, 0.17);
  for (const x of [-0.1, 0.1]) put(body, ball(0.045, 0), eye, x, 1.64, 0.44).castShadow = false;
  ({
    short() { put(body, cone(0.34, 0.5), main, 0, 2.02, -0.08).rotation.x = -0.35; },
    tall() { put(body, cone(0.34, 0.85), main, 0, 2.18, -0.12).rotation.x = -0.2; },
    drooping() { put(body, cone(0.35, 0.5), main, 0, 1.96, -0.14).rotation.x = -0.8; put(body, cone(0.15, 0.42), main, 0, 1.96, -0.45).rotation.x = -2.2; put(body, ball(0.08), accent, 0, 1.8, -0.6); },
    round() { put(body, ball(0.3), main, 0, 1.8, -0.1); put(body, ball(0.09), accent, 0, 2.12, -0.12); },
    eared() { for (const s of [-1, 1]) put(body, cone(0.15, 0.4, 6), main, s * 0.24, 2.02, -0.04).rotation.z = -s * 0.35; },
  })[look.hood]();
  ({
    hem() { band(0.03, 0.16, accent); },
    stripes() { for (const y of [0.1, 0.34, 0.58]) band(y, 0.09, accent); },
    patches() { for (const [a, y, r] of [[0.5, 0.35, 0.3], [-0.7, 0.6, 0.2], [2.4, 0.45, 0.4], [-2.2, 0.3, 0.1]]) { const o = put(body, box(0.2, 0.2, 0.05), accent, Math.sin(a) * at(y), y, Math.cos(a) * at(y)); o.rotation.set(-0.38, a, r, 'YXZ'); } },
    sash() { band(0.66, 0.12, accent); put(body, box(0.1, 0.42, 0.04), accent, 0.16, 0.5, at(0.5) + 0.02).rotation.x = -0.38; },
    stars() { for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 0.16 + i * 0.075; put(body, new THREE.OctahedronGeometry(0.05), pale, Math.sin(a) * (at(y) + 0.01), y, Math.cos(a) * (at(y) + 0.01)); } },
  })[look.mark]();
  ({
    none() {},
    cape() { const o = put(body, new THREE.CylinderGeometry(0.3, 0.62, 0.95, 9, 1, false, Math.PI * 0.62, Math.PI * 0.76), dark, 0, 0.88, -0.08); o.rotation.x = 0.06; put(body, ball(0.06), metal, 0, 1.2, 0.27); },
    collar() { put(body, cone(0.5, 0.34, 9), dark, 0, 1.16); put(body, ball(0.055), metal, 0, 1.12, 0.34); },
    scarf() { put(body, ring(0.27, 0.085), accent, 0, 1.27, 0.03).rotation.x = Math.PI / 2; put(body, box(0.15, 0.42, 0.06), accent, -0.14, 1.04, 0.35).rotation.x = -0.25; },
  })[look.mantle]();
  const arms = [-1, 1].map(s => { const p = pivot(body, s * 0.36, 1.2, 0.05); put(p, cyl(0.09, 0.14, 0.65, 6), main, s * 0.05, -0.28, 0.05); return p; });
  giveTool(role, { put, pivot, arm: arms[1], body, main, dark, metal, pale, ink, accent, back: -0.44 });

  return {
    g, arms, look,
    paint(own, pulse) { for (const [m, c, lit] of mats) { m.color.lerpColors(GRAY, c, own); if (lit) { m.emissive.copy(c); m.emissiveIntensity = own * 0.15 + pulse * 0.35; } } },
    stride() {}, // the robe hides the feet
  };
}
