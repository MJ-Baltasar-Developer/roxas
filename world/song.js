// Writes the soundtrack. Each piece has a fixed character, but its melody and details are composed anew every time. No sound here, so it can be tested in Node.
const MAJOR = [0, 2, 4, 5, 7, 9, 11], LYDIAN = [0, 2, 4, 6, 7, 9, 11], DORIAN = [0, 2, 3, 5, 7, 9, 10], MINOR = [0, 2, 3, 5, 7, 8, 10], MIXO = [0, 2, 4, 5, 7, 9, 10];
// a and b are chord roots as scale steps, one for each bar. Rhythms are note lengths in beats; a negative length is a rest.
export const TRACKS = [
  { title: 'Lamps at Dusk', key: 50, scale: MAJOR, bpm: 72, beats: 4, a: [0, 5, 3, 4, 2, 5, 1, 4], b: [3, 4, 2, 5, 3, 1, 4, 4], lead: 'piano', backing: 'roll', rhythms: [[1.5, 0.5, 2], [1, 1, 2], [-1, 1, 1, 1], [3, 1]] },
  { title: 'The Slow Jeepney', key: 55, scale: MIXO, bpm: 96, beats: 4, a: [0, 0, 6, 3, 0, 0, 3, 4], b: [5, 3, 0, 4, 5, 3, 6, 6], lead: 'flute', backing: 'chug', brush: true, rhythms: [[1, 0.5, 0.5, 2], [1.5, 1.5, 1], [-0.5, 0.5, 1, 2], [2, 1, 1]] },
  { title: 'Paper Boats', key: 53, scale: MAJOR, bpm: 96, beats: 3, a: [0, 4, 5, 2, 3, 0, 1, 4], b: [5, 2, 3, 0, 5, 1, 4, 4], lead: 'box', backing: 'waltz', rhythms: [[2, 1], [1, 1, 1], [1.5, 0.5, 1], [3]] },
  { title: 'Workshop Rain', key: 57, scale: DORIAN, bpm: 84, beats: 4, a: [0, 3, 0, 6, 0, 3, 2, 4], b: [2, 6, 3, 0, 2, 6, 4, 4], lead: 'pluck', backing: 'drops', brush: true, rhythms: [[0.5, 0.5, 1, 2], [-0.5, 1, 0.5, 1, 1], [1, 1, -1, 1], [2, 2]] },
  { title: 'Above the Clouds', key: 51, scale: LYDIAN, bpm: 60, beats: 4, a: [0, 1, 0, 4, 5, 1, 2, 1], b: [5, 2, 1, 0, 3, 1, 4, 4], lead: 'flute', backing: 'glass', rhythms: [[3, 1], [2, 2], [-1, 3], [1, 1, 2]] },
  { title: 'Letters Home', key: 52, scale: MINOR, bpm: 66, beats: 6, a: [0, 5, 2, 6, 0, 3, 5, 4], b: [2, 6, 3, 0, 5, 2, 4, 4], lead: 'piano', backing: 'sway', rhythms: [[2, 1, 3], [1, 1, 1, 3], [3, 2, 1], [-1, 2, 3]] },
];
const FORM = ['intro', 'a', 'b', 'a', 'break', 'b', 'a', 'outro'];

export function compose(track, rand = Math.random) {
  const pick = list => list[Math.floor(rand() * list.length)];
  const pitch = step => track.key + 12 * Math.floor(step / 7) + track.scale[((step % 7) + 7) % 7];
  const chord = root => [0, 2, 4, 6].map(x => { let n = pitch(root + x); while (n < 54) n += 12; while (n > 71) n -= 12; return n; }).sort((x, y) => x - y);

  // A phrase is two bars. Sections go: phrase, varied answer, new idea, cadence. That keeps a tune recognisable without looping it.
  function phrase(roots, rhythm, start, shape, ending) {
    let step = start;
    return roots.map((root, i) => {
      const notes = []; let at = 0;
      rhythm[i].forEach((len, k) => {
        if (len < 0) { at -= len; return; }
        const last = ending && i === roots.length - 1 && k === rhythm[i].length - 1;
        step += shape[(i * 3 + k) % shape.length];
        if (at % 2 === 0 || last) { // land on a chord note on the strong beats
          const near = [-2, -1, 0, 1, 2].map(d => step + d).filter(s => [0, 2, 4].includes((((s - root) % 7) + 7) % 7));
          step = near.sort((x, y) => Math.abs(x - step) - Math.abs(y - step))[0];
        }
        if (step > 18) step -= 4; if (step < 7) step += 4;
        notes.push([at, pitch(step), len]); at += len;
      });
      return notes;
    });
  }
  const shape = () => Array.from({ length: 5 }, () => pick([-2, -1, -1, 1, 1, 2, 3, -3]));
  function theme(roots, base) {
    const r1 = [pick(track.rhythms), pick(track.rhythms)], r2 = [pick(track.rhythms), pick(track.rhythms)], s1 = shape(), s2 = shape(), start = base + pick([0, 2, 4]);
    return again => {
      const vary = s => (again ? s.map(x => (rand() < 0.3 ? -x : x)) : s);
      return [...phrase(roots.slice(0, 2), r1, start, s1), ...phrase(roots.slice(2, 4), r1, start + pick([-1, 1, 2]), vary(s1)), ...phrase(roots.slice(4, 6), r2, start + pick([2, 3]), vary(s2)), ...phrase(roots.slice(6, 8), [r2[0], track.rhythms.at(-1)], start, vary(s2), true)];
    };
  }
  const themes = { a: theme(track.a, 9), b: theme(track.b, 11) }, seen = {};
  const bars = [];
  for (const part of FORM) {
    const roots = { intro: track.a.slice(0, 4), a: track.a, b: track.b, break: track.b.slice(0, 4), outro: [track.a[4], track.a[5], 4, 0] }[part];
    const tune = themes[part]?.(seen[part]); seen[part] = (seen[part] || 0) + 1;
    const full = { intro: 0, a: 1, b: 2, break: 0, outro: 0 }[part] + (seen[part] > 1 && part === 'a' ? 1 : 0);
    roots.forEach((root, i) => { let bass = pitch(root); while (bass > 47) bass -= 12; bars.push({ part, bass, chord: chord(root), melody: tune ? tune[i] : [], full, last: part === 'outro' && i === 3 }); });
  }
  return { title: track.title, beat: 60 / track.bpm, beats: track.beats, lead: track.lead, backing: track.backing, brush: !!track.brush, bars };
}

/** Plays every piece once in a random order, then shuffles again. Never the same piece twice in a row. */
export function playlist(rand = Math.random) {
  let queue = [], last;
  return () => {
    if (!queue.length) {
      queue = [...TRACKS];
      for (let i = queue.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [queue[i], queue[j]] = [queue[j], queue[i]]; }
      if (queue[0] === last) queue.push(queue.shift());
    }
    last = queue.shift();
    return compose(last, rand);
  };
}
