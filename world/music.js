// Original music and sound, made with the Web Audio API as it plays. No recordings.
import { playlist } from './song.js';

const hz = n => 440 * 2 ** ((n - 69) / 12);
export function createMusic(ctx, out = ctx.destination, following = playlist()) {
  const master = ctx.createGain(), limit = ctx.createDynamicsCompressor(), wet = ctx.createGain(), echo = ctx.createConvolver();
  limit.threshold.value = -12; limit.ratio.value = 8; master.gain.value = 0.5;
  const tail = ctx.createBuffer(2, ctx.sampleRate * 2.6, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = tail.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
  echo.buffer = tail; wet.gain.value = 0.32;
  wet.connect(echo).connect(master); master.connect(limit).connect(out);

  function tone(freq, at, length, level, { type = 'sine', attack = 0.008, cut = 3000, wetness = 1 } = {}) {
    const osc = ctx.createOscillator(), gain = ctx.createGain(), low = ctx.createBiquadFilter();
    osc.type = type; osc.frequency.value = freq; low.type = 'lowpass'; low.frequency.value = cut;
    gain.gain.setValueAtTime(0.0001, at); gain.gain.exponentialRampToValueAtTime(level, at + attack); gain.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(attack + 0.05, length));
    osc.connect(low).connect(gain); gain.connect(master);
    if (wetness) gain.connect(wet);
    osc.start(at); osc.stop(at + length + 0.1);
  }
  const piano = (n, at, length, level) => { tone(hz(n), at, length + 1.2, level, { type: 'triangle', cut: 1800 }); tone(hz(n) * 2, at, 0.6, level * 0.18); };
  const pad = (n, at, length, level) => { for (const bend of [0.997, 1.003]) tone(hz(n) * bend, at, length, level, { type: 'sawtooth', attack: length * 0.4, cut: 520 }); };

  // Wind and a quiet fire, from one looped second-by-second noise
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const wind = ctx.createBufferSource(), windLow = ctx.createBiquadFilter(), windGain = ctx.createGain(), sway = ctx.createOscillator(), swayBy = ctx.createGain();
  wind.buffer = noise; wind.loop = true; windLow.type = 'lowpass'; windLow.frequency.value = 380; windGain.gain.value = 0.035;
  sway.frequency.value = 0.09; swayBy.gain.value = 0.02; sway.connect(swayBy).connect(windGain.gain);
  wind.connect(windLow).connect(windGain).connect(master); wind.start(); sway.start();
  const cricket = at => { for (let i = 0; i < 4; i++) tone(4300, at + i * 0.065, 0.045, 0.006, { attack: 0.01, cut: 9000, wetness: 0 }); };
  const bird = at => { const f = 1900 + Math.random() * 900; for (let i = 0; i < 3; i++) tone(f * (1 + i * 0.12), at + i * 0.12, 0.1, 0.008, { attack: 0.02, cut: 6000 }); };

  // Instruments for the tunes and the backing
  const flute = (n, at, length, level) => { tone(hz(n), at, length + 0.25, level, { attack: Math.min(0.14, length * 0.3), cut: 2200 }); tone(hz(n) * 2.004, at, length, level * 0.12, { attack: 0.1 }); };
  const box = (n, at, length, level) => { tone(hz(n + 12), at, 1.6, level * 0.6); tone(hz(n + 12) * 2.76, at, 0.35, level * 0.13, { cut: 8000 }); };
  const pluck = (n, at, length, level) => { tone(hz(n), at, 0.7, level, { type: 'triangle', attack: 0.004, cut: 2400 }); tone(hz(n) * 3, at, 0.12, level * 0.15, { cut: 5000 }); };
  const leads = { piano: [piano, 0.085], flute: [flute, 0.075], box: [box, 0.1], pluck: [pluck, 0.11] };
  function brush(at, level) {
    const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = noise; band.type = 'highpass'; band.frequency.value = 5200; gain.gain.setValueAtTime(level, at); gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.13);
    src.connect(band).connect(gain).connect(master); src.start(at, Math.random() * 3); src.stop(at + 0.15);
  }
  // Each piece has its own backing. More helpers at work fill in more of it.
  const backings = {
    roll(b, at, beat, beats, more) { [0, 2, 1, 3, 2, 1, 3, 2].forEach((k, i) => { if (more || i % 2 === 0) piano(b.chord[k], at + i * beat / 2, 0.5, 0.04); }); },
    chug(b, at, beat, beats, more) { for (let i = 0; i < beats * 2; i++) if (more || i % 4 !== 3) pluck(b.chord[[0, 2, 1, 2][i % 4]], at + i * beat / 2, 0.3, i % 2 ? 0.025 : 0.045); },
    waltz(b, at, beat, beats, more) { for (const k of [1, 2]) for (const n of b.chord.slice(k === 1 || more ? 1 : 2)) piano(n, at + k * beat, 0.3, 0.028); },
    drops(b, at, beat, beats, more) { for (let i = 0; i < beats * 2; i++) if (Math.random() < (more ? 0.7 : 0.4)) box(b.chord[Math.floor(Math.random() * 4)], at + i * beat / 2, 0.3, 0.035); },
    glass(b, at, beat, beats, more) { b.chord.forEach((n, i) => box(n, at + i * beat, 1, more ? 0.045 : 0.03)); },
    sway(b, at, beat, beats, more) { [0, 1, 2, 3, 2, 1].forEach((k, i) => { if (more || i % 3 !== 2) pluck(b.chord[k], at + i * beat, 0.6, i % 3 ? 0.035 : 0.05); }); },
  };

  let piece = following(), bar = 0, next = ctx.currentTime + 0.15, titles = [[0, piece.title]];
  function playBar(at, busy) {
    const b = piece.bars[bar], { beat, beats } = piece, long = beat * beats, loose = () => Math.random() * 0.012;
    tone(hz(b.bass), at, long * (b.last ? 1.6 : 1), 0.15, { type: 'triangle', cut: 420, wetness: 0 });
    if (b.part !== 'intro' || bar > 1) for (const n of b.chord.slice(0, 3)) pad(n, at, long * 1.15, b.full > 1 ? 0.015 : 0.011);
    if (b.last) b.chord.forEach((n, i) => piano(n, at + i * 0.12, long, 0.05));
    else backings[piece.backing](b, at, beat, beats, busy > 0 || b.full > 1);
    const [play, level] = leads[piece.lead];
    for (const [when, n, len] of b.melody) play(n, at + when * beat + loose(), len * beat, level);
    if (busy > 1 && b.full) for (const [when, n, len] of b.melody) if (len >= 2) tone(hz(n + 12), at + (when + 1) * beat, 0.6, 0.012);
    if (piece.brush && b.full) for (let i = 0; i < beats; i++) brush(at + i * beat, i % 2 ? 0.022 : 0.01);
    if (Math.random() < 0.4) cricket(at + Math.random() * long);
    if (Math.random() < 0.15) bird(at + Math.random() * long);
    next = at + long;
    if (++bar === piece.bars.length) { next += 3; begin(); } // a breath between pieces
  }
  function begin() { piece = following(); bar = 0; titles.push([next, piece.title]); }

  return {
    /** Call often. Plans far enough ahead for a browser tab in the background. */
    plan(busy = 0, ahead = 2.5) {
      if (next < ctx.currentTime) next = ctx.currentTime + 0.1;
      while (next < ctx.currentTime + ahead) playBar(next, busy);
    },
    /** Lets the notes already planned ring out, then starts another piece. */
    skip() { titles = titles.filter(([t]) => t <= ctx.currentTime); begin(); },
    get title() { while (titles.length > 1 && titles[1][0] <= ctx.currentTime) titles.shift(); return titles[0][1]; },
    volume(v) { master.gain.setTargetAtTime(v, ctx.currentTime, 0.08); },
    effect(kind) {
      const at = ctx.currentTime + 0.02, run = (list, gap, level) => list.forEach((n, i) => tone(hz(n), at + i * gap, 0.9, level));
      if (kind === 'arrive') run([74, 81], 0.12, 0.05);
      if (kind === 'finish') run([74, 78, 81, 86], 0.1, 0.06);
      if (kind === 'tool') tone(hz([81, 83, 86][Math.floor(Math.random() * 3)]), at, 0.18, 0.018);
      if (kind === 'fail') run([57, 56], 0.18, 0.06);
      if (kind === 'bell') run([62, 57, 59, 50], 0.9, 0.09);
    },
  };
}
