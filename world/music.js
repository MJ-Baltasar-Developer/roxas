// Original music and sound, made with the Web Audio API as it plays. No recordings.
const hz = n => 440 * 2 ** ((n - 69) / 12);
const BEAT = 60 / 76, BAR = BEAT * 4;
// Eight slow bars in D major: [bass, chord notes]
const CHORDS = [[38, [57, 62, 66, 69]], [37, [57, 61, 64, 69]], [35, [57, 62, 66, 71]], [43, [59, 62, 66, 71]], [40, [59, 62, 67, 71]], [42, [57, 61, 66, 69]], [43, [59, 62, 67, 74]], [45, [57, 62, 64, 69]]];
// Two melodies, as [beat, note, length]. They take turns, with empty rounds between them.
const TUNES = [
  [[0, 78, 1.5], [1.5, 76, 0.5], [2, 74, 2], [4.5, 73, 0.5], [5, 74, 1], [6, 69, 2], [8, 71, 1.5], [9.5, 74, 0.5], [10, 78, 2], [13, 76, 1], [14, 74, 2], [16, 79, 1.5], [17.5, 78, 0.5], [18, 76, 2], [21, 73, 1], [22, 76, 2], [24, 74, 3], [28, 71, 1], [29, 73, 1], [30, 74, 2]],
  [[0, 69, 1], [1, 74, 1], [2, 78, 2], [5, 81, 1], [6, 78, 2], [8.5, 76, 0.5], [9, 74, 1], [10, 71, 2], [12, 74, 3], [16, 71, 1], [17, 74, 1], [18, 79, 2], [21, 78, 0.5], [21.5, 76, 0.5], [22, 73, 2], [24, 74, 1.5], [25.5, 76, 0.5], [26, 78, 2], [28, 76, 4]],
];

export function createMusic(ctx, out = ctx.destination) {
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

  let bar = 0, next = ctx.currentTime + 0.15;
  function playBar(at, busy) {
    const [bass, notes] = CHORDS[bar % 8], round = Math.floor(bar / 8);
    tone(hz(bass), at, BAR, 0.16, { type: 'triangle', cut: 420, wetness: 0 });
    for (const n of notes.slice(0, 3)) pad(n, at, BAR * 1.15, 0.014);
    const pattern = [0, 2, 1, 3, 2, 1, 3, 2];
    // The piano fills in as more agents work.
    pattern.forEach((k, i) => { if (busy > 0 || i % 2 === 0) piano(notes[k], at + i * BEAT / 2 + Math.random() * 0.012, 0.5, 0.045); });
    if (busy > 1) for (let i = 0; i < 4; i++) tone(hz(notes[i] + 24), at + (i + 0.5) * BEAT, 0.5, 0.012);
    if (round % 3) for (const [b, n, len] of TUNES[round % 3 - 1]) if (Math.floor(b / 4) === bar % 8) piano(n, at + (b % 4) * BEAT, len * BEAT, 0.1);
    if (Math.random() < 0.7) cricket(at + Math.random() * BAR);
    if (Math.random() < 0.25) bird(at + Math.random() * BAR);
    bar++;
  }

  return {
    /** Call often. Plans far enough ahead for a browser tab in the background. */
    plan(busy = 0, ahead = 2.5) {
      if (next < ctx.currentTime) next = ctx.currentTime + 0.1;
      while (next < ctx.currentTime + ahead) { playBar(next, busy); next += BAR; }
    },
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
