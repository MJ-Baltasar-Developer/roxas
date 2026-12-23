// Appends one event while the world is open. Must never disturb the session: any error is ignored.
import { appendFileSync, readFileSync, statSync } from 'node:fs';
import { FLAG, EVENTS, FRESH_MS, MAX_BYTES } from '../world/paths.mjs';
import { toEvent } from './event.mjs';

try {
  if (Date.now() - statSync(FLAG).mtimeMs < FRESH_MS) {
    let size = 0;
    try { size = statSync(EVENTS).size; } catch {}
    const ev = size < MAX_BYTES && toEvent(JSON.parse(readFileSync(0, 'utf8')));
    if (ev) appendFileSync(EVENTS, JSON.stringify(ev) + '\n');
  }
} catch {}
