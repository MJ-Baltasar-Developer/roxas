import { homedir } from 'node:os';
import { join } from 'node:path';

export const HOME = process.env.ROXAS_HOME || join(homedir(), '.roxas');
export const FLAG = join(HOME, 'world.json');
export const EVENTS = join(HOME, 'events.jsonl');
export const FRESH_MS = 90_000;       // the server touches FLAG every 30 s
export const MAX_BYTES = 20_000_000;
