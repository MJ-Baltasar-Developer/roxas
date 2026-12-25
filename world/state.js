// Turns hook events into the state the world draws. No drawing here, so it can be tested in Node.
export const ROLES = {
  orchestrator: { name: 'Silim', place: 'Clock tower', color: 0xffc56b },
  researcher: { name: 'Researcher', place: 'Library', color: 0x6fb7ff },
  builder: { name: 'Builder', place: 'Forge', color: 0xff8a4c },
  writer: { name: 'Writer', place: 'Study', color: 0x7fdc9a },
  formatter: { name: 'Formatter', place: 'Press', color: 0xffe066 },
  evaluator: { name: 'Evaluator', place: 'Watchtower', color: 0xc79bff },
  scout: { name: 'Scout', place: 'Camp', color: 0x5fe0d0 },
  guest: { name: 'Guest', place: 'Camp', color: 0xff9ec4 },
};

// Places you can visit. A place's key is the role that works there.
export const PLACES = {
  orchestrator: { name: 'Clock tower', about: 'Where your main chat works. Silim plans here, sends out helpers, and checks what they bring back. The five lamps light up as chapters are finished.' },
  rest: { name: 'Quiet edge', about: 'Where Silim waits for your next message, usually with an ice cream. After ten quiet minutes he falls asleep.' },
  researcher: { name: 'Library', about: 'Researchers answer one question at a time from trusted sources, and give a link for each outside claim. Used by /roxas:plan.' },
  builder: { name: 'Forge', about: 'Builders make one approved task at a time, starting with a test. The fire burns brighter while they work. Used by /roxas:sprint.' },
  writer: { name: 'Study', about: 'Writers turn notes and findings into the longer chapters, using only what they were given.' },
  formatter: { name: 'Press', about: 'Formatters tidy tables, headings, links, and spelling without changing the meaning.' },
  evaluator: { name: 'Watchtower', about: 'Evaluators review finished work they did not build, and report what is wrong. They cannot edit files. Used by /roxas:evaluate.' },
  guest: { name: 'Camp', about: 'Scouts set out from here to map code they have not seen before. Visitors, such as Claude Code\'s built-in agents, stay here too.' },
};
export const placeOf = a => (a.id === 'lead' && a.state !== 'working' ? 'rest' : a.role === 'scout' ? 'guest' : a.role);
export const whoIsAt = (w, key) => [...w.agents.values()].filter(a => !a.end && placeOf(a) === key);

export const roleOf = type => {
  const m = /^roxas:(\w+)$/.exec(type || '');
  return m && m[1] !== 'orchestrator' && ROLES[m[1]] ? m[1] : 'guest';
};
export const whoIs = a => (a.role === 'guest' ? a.type : a.role === 'orchestrator' && a.id !== 'lead' ? 'Main chat' : ROLES[a.role].name);
export const modelName = id => {
  const m = /(opus|sonnet|haiku|fable)(?:-(\d+)(?:-(\d{1,2}))?(?!\d))?/i.exec(id || '');
  return m ? m[1][0].toUpperCase() + m[1].slice(1).toLowerCase() + (m[2] ? ` ${m[2]}${m[3] ? '.' + m[3] : ''}` : '') : '';
};
export function toolKind(tool = '') {
  if (/^(Read|Grep|Glob)$/.test(tool)) return 'read';
  if (/^(Edit|Write|NotebookEdit)$/.test(tool)) return 'write';
  if (/^(Bash|PowerShell)$/.test(tool)) return 'run';
  if (/^Web/.test(tool)) return 'web';
  if (/^(Agent|Task)$/.test(tool)) return 'delegate';
  return 'other';
}
export function describe(tool, d) {
  const verb = { read: 'Reading', write: 'Writing', run: 'Running a command', web: 'Searching the web', delegate: 'Sending out an agent' }[toolKind(tool)];
  if (tool === 'Skill') return `Using ${d || 'a skill'}`;
  if (tool === 'SubagentHandback') return 'Reporting back';
  if (toolKind(tool) === 'run' && d) return d;
  if (toolKind(tool) === 'delegate' && d) return `${verb}: ${d}`;
  if (!verb) return `Using ${(tool || 'a tool').replace(/^mcp__.*__/, '').replace(/[_-]/g, ' ')}`;
  return ['read', 'write'].includes(toolKind(tool)) ? `${verb} ${d || 'files'}` : verb;
}

// Silim, the lead, is always there. The first chat that shows activity takes his place, so he never stands twice for one chat.
const resting = (last = 0) => ({ id: 'lead', session: '', role: 'orchestrator', type: 'main chat', project: '', model: '', task: '', doing: 'Waiting for you', state: 'idle', calls: 0, fails: 0, start: 0, last, end: 0 });
export const newWorld = (now = Date.now()) => ({ agents: new Map([['lead', resting(now)]]), closed: new Set(), log: [], waiting: [], calls: 0, finished: 0 });
/** The lead sleeps after ten quiet minutes, or at once when his chat closes. */
export const asleep = (a, now) => a.id === 'lead' && a.state === 'idle' && now - a.last > 600_000;

function agent(w, ev, main) {
  const lead = w.agents.get('lead');
  if (main && !lead.session) Object.assign(lead, { session: ev.s, project: ev.p || '', doing: 'Listening', start: ev.t });
  const id = !main ? ev.a : lead.session === ev.s ? 'lead' : `main:${ev.s}`;
  let a = w.agents.get(id);
  if (!a) {
    a = { id, session: ev.s, role: main ? 'orchestrator' : roleOf(ev.k), type: main ? 'main chat' : ev.k || 'agent', project: ev.p || '',
      model: '', task: '', doing: main ? 'Listening' : 'Waking up', state: main ? 'idle' : 'working', calls: 0, fails: 0, start: ev.t, last: ev.t, end: 0 };
    w.agents.set(id, a);
  }
  a.last = ev.t;
  if (ev.m) a.model = modelName(ev.m) || a.model;
  return a;
}
/** What to show at the top: the main chat that is busy, or else the latest one, with its project and current step. */
export function current(w) {
  const chats = [...w.agents.values()].filter(a => a.role === 'orchestrator' && !a.end && a.session);
  const a = chats.sort((x, y) => (y.state === 'working') - (x.state === 'working') || y.last - x.last)[0];
  if (!a) return { project: '', doing: 'Waiting for you', last: '' };
  const helpers = [...w.agents.values()].filter(x => x.session === a.session && x.role !== 'orchestrator' && !x.end);
  const doing = a.state !== 'working' && helpers.length ? `Waiting for ${helpers.length === 1 ? 'a helper' : `${helpers.length} helpers`}: ${helpers.map(x => x.task || x.doing).join(', ')}` : a.doing;
  return { project: a.project, doing, last: a.step && a.step !== doing ? a.step : '' };
}
function log(w, ev, a, text) {
  w.log.push({ t: ev.t, role: a.role, text });
  if (w.log.length > 200) w.log.splice(0, 100);
}

/** A closed chat leaves with its helpers. The lead stays on the island and goes to sleep. */
function close(w, ev) {
  w.closed.add(ev.s);
  w.waiting = w.waiting.filter(x => x.s !== ev.s);
  const ids = [];
  for (const a of w.agents.values()) {
    if (a.session !== ev.s || a.end) continue;
    if (a.id === 'lead') { w.agents.set('lead', resting()); continue; }
    a.state = 'done'; a.end = ev.t; a.doing = 'Leaving'; ids.push(a.id);
  }
  return { kind: 'close', ids };
}

/** Applies one event and returns what the drawing should react to, or null. */
export function apply(w, ev) {
  if (!ev || !ev.s || !ev.e) return null;
  const main = !ev.a;
  if (main && ev.e === 'SessionEnd') return close(w, ev);
  if (w.closed.has(ev.s)) {             // Late events do not bring a closed chat back. Opening it again does.
    if (!main || !['SessionStart', 'UserPromptSubmit'].includes(ev.e)) return null;
    w.closed.delete(ev.s); w.agents.delete(`main:${ev.s}`);
  }
  if (ev.e === 'SubagentStart') {
    if (main) return null;
    const known = w.agents.get(ev.a);
    const a = agent(w, ev, false);
    if (known) { if (!known.end) return null; a.state = 'working'; a.end = 0; a.doing = 'Back to work'; }
    if (!a.task) {
      const i = w.waiting.findIndex(x => x.s === ev.s && x.k === ev.k);
      if (i >= 0) a.task = w.waiting.splice(i, 1)[0].d;
    }
    log(w, ev, a, `${whoIs(a)} arrived${a.task ? `: ${a.task}` : ''}`);
    return { kind: 'arrive', id: a.id };
  }
  if (ev.e === 'SubagentStop') {
    const a = ev.a && w.agents.get(ev.a);
    if (!a || a.end) return null;       // Claude Code's own helper agents also send this event.
    if (ev.m) a.model = modelName(ev.m) || a.model;
    a.state = 'done'; a.end = ev.t; a.doing = 'Finished'; w.finished++;
    log(w, ev, a, `${whoIs(a)} finished after ${a.calls} step${a.calls === 1 ? '' : 's'}`);
    return { kind: 'finish', id: a.id };
  }
  // Hooks run side by side, so a tool event can land just after its agent finished.
  if (!main && w.agents.get(ev.a)?.end) return null;
  const a = agent(w, ev, main);
  if (ev.e === 'PreToolUse') {
    a.state = 'working'; a.calls++; w.calls++;
    a.doing = a.step = describe(ev.tool, ev.d);
    if (ev.w) a.project = ev.w;
    if (toolKind(ev.tool) === 'delegate' && ev.d) w.waiting.push({ s: ev.s, k: ev.child, d: ev.d });
    if (w.waiting.length > 50) w.waiting.shift();
    return { kind: 'tool', id: a.id, tool: toolKind(ev.tool) };
  }
  if (ev.e === 'PostToolUse') {         // Only Agent calls: this links the task label to the exact agent.
    const child = ev.childId && w.agents.get(ev.childId);
    if (child && ev.d) child.task = ev.d;
    return null;
  }
  if (ev.e === 'PostToolUseFailure') {
    a.fails++;
    log(w, ev, a, `${whoIs(a)} hit an error (${ev.tool || 'tool'})`);
    return { kind: 'fail', id: a.id };
  }
  if (main && ev.e === 'UserPromptSubmit') { a.state = 'working'; a.doing = 'Thinking'; return { kind: 'prompt', id: a.id }; }
  if (main && ev.e === 'Stop') { a.state = 'idle'; a.doing = 'Waiting for you'; return { kind: 'rest', id: a.id }; }
  return null;
}

/** Drops agents that finished a while ago, and main chats that have been quiet for two hours. The lead himself stays, and rests. */
export function prune(w, now, keepMs = 12_000) {
  const gone = [];
  for (const a of w.agents.values()) {
    if (a.id === 'lead') { if (a.session && now - a.last > 2 * 3_600_000) w.agents.set('lead', resting()); continue; }
    if ((a.end && now - a.end > keepMs) || now - a.last > 2 * 3_600_000) { w.agents.delete(a.id); gone.push(a.id); }
  }
  return gone;
}
