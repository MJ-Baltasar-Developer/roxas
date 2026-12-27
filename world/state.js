// Turns hook events into the state the world draws. No drawing here, so it can be tested in Node.
export const ROLES = {
  orchestrator: { name: 'Silim', does: 'Talks with you, plans, and checks the work', color: 0xffc56b },
  researcher: { name: 'Researcher', does: 'Looks up facts and notes where they came from', color: 0x6fb7ff },
  builder: { name: 'Builder', does: 'Makes one small piece and tests it', color: 0xff8a4c },
  writer: { name: 'Writer', does: 'Turns notes into the written plan', color: 0x7fdc9a },
  formatter: { name: 'Formatter', does: 'Tidies pages without changing the meaning', color: 0xffe066 },
  evaluator: { name: 'Evaluator', does: 'Looks for mistakes in work it did not make', color: 0xc79bff },
  scout: { name: 'Scout', does: 'Explores a project to learn how it fits together', color: 0x5fe0d0 },
  guest: { name: 'Guest', does: 'A visiting helper that is not part of Roxas', color: 0xff9ec4 },
};

// Places you can visit. A place's key is the role that works there. `local` is its Filipino name.
export const PLACES = {
  orchestrator: { name: 'Lighthouse', local: 'Parola', about: 'Where your main chat works. Silim plans here, sends out helpers, and checks what they bring back. The light turns toward whoever is working. The five star lanterns, called parol, light up as chapters are finished.' },
  rest: { name: 'Baywalk', local: '', about: 'Where Silim waits for your next message, usually with a cup of taho, a warm and sweet tofu snack. After ten quiet minutes he falls asleep.' },
  researcher: { name: 'Library', local: 'Aklatan', about: 'Researchers answer one question at a time from trusted sources, and give a link for each outside claim. Used by /roxas:plan.' },
  builder: { name: 'Forge', local: 'Pandayan', about: 'Builders make one approved task at a time, starting with a test. The fire burns brighter while they work. Used by /roxas:sprint.' },
  writer: { name: 'Study', local: 'Sulatan', about: 'Writers turn notes and findings into the longer chapters, using only what they were given.' },
  formatter: { name: 'Print shop', local: 'Palimbagan', about: 'Formatters tidy tables, headings, links, and spelling without changing the meaning.' },
  evaluator: { name: 'Watchtower', local: 'Bantayan', about: 'Evaluators review finished work they did not build, and report what is wrong. They have no editing tools. Used by /roxas:evaluate.' },
  guest: { name: 'Guest hut', local: 'Bahay kubo', about: 'Scouts set out from here to explore code they have not seen before. Visitors, such as Claude Code\'s built-in agents, stay here too.' },
};

// How Roxas works, in order. The panel lights up the stage that is happening, and the tour visits each one.
export const STAGES = [
  { key: 'understand', name: 'Understand', place: 'guest', short: 'Read the project and its notes first', about: 'Before changing anything, Roxas reads the notes from last time. In a project it does not know yet, scouts explore the code and draw a short map of it.' },
  { key: 'plan', name: 'Plan', place: 'writer', short: 'Write the plan, then ask you', about: 'For something new, researchers look up facts and writers put the plan on paper. Building starts only after you approve it. Small fixes skip this.' },
  { key: 'build', name: 'Build', place: 'builder', short: 'Make small pieces, with tests', about: 'The plan is cut into small tasks. Each builder makes one and tests it. Silim then checks the result himself, because "done" is not proof.' },
  { key: 'check', name: 'Check', place: 'evaluator', short: 'Look for mistakes', about: 'A reviewer who did not build the work compares it with the plan. It has no editing tools, so all it can do is report what it finds. You decide what gets fixed.' },
  { key: 'remember', name: 'Remember', place: 'orchestrator', short: 'Save notes for next time', about: 'Roxas writes down what is finished, what comes next, and what not to try again. A new chat reads that page first, so it can carry on from here.' },
];
const SKILL_STAGE = { learn: 'understand', connect: 'understand', continue: 'understand', start: 'plan', plan: 'plan', test: 'plan', sprint: 'build', evaluate: 'check', handoff: 'remember' };
const ROLE_STAGE = { scout: 'understand', researcher: 'plan', writer: 'plan', formatter: 'plan', builder: 'build', evaluator: 'check' };
/** Which stage a step belongs to, judged only from what the step shows. Empty when it does not say, and then the stage stays as it was. */
export function stageOf(role, tool, d = '') {
  if (ROLE_STAGE[role]) return ROLE_STAGE[role];
  if (tool === 'Skill') return SKILL_STAGE[/^roxas:(\w+)$/.exec(d)?.[1]] || '';
  const kind = toolKind(tool);
  if (kind === 'read' || kind === 'web') return 'understand';
  if (kind === 'run') return /\b(tests?|checks?|verify|lint|review)\b/i.test(d) ? 'check' : '';
  if (kind !== 'write') return '';
  if (/^(STATUS|HANDOFF|04-results)\.md$/i.test(d)) return 'remember';
  if (/^0[1-3]-[\w-]+\.md$/.test(d)) return 'plan';
  return /^05-evaluation\.md$/.test(d) ? 'check' : 'build';
}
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
/** What a file is, in everyday words. */
export function fileKind(d = '') {
  if (/^(STATUS|HANDOFF)\.md$/i.test(d)) return 'the project notes';
  if (/^00-codebase\.md$/.test(d)) return 'the project map';
  if (/^0[1-3]-[\w-]+\.md$/.test(d)) return 'the plan';
  if (/^04-results\.md$/.test(d)) return 'the results';
  if (/^05-evaluation\.md$/.test(d)) return 'the review';
  if (/[._-](test|spec)\.\w+$/i.test(d) || /^test_/i.test(d)) return 'a test';
  if (/\.(md|mdx|txt|pdf|docx?)$/i.test(d)) return 'a document';
  if (/\.(css|scss|less)$/i.test(d)) return 'the page styling';
  if (/\.(html?|vue|svelte|tsx|jsx)$/i.test(d)) return 'a screen';
  if (/\.(png|jpe?g|gif|svg|webp|ico)$/i.test(d)) return 'a picture';
  if (/\.(json|ya?ml|toml|ini|env|config)$/i.test(d)) return 'a settings or data file';
  return /\.\w+$/.test(d) ? 'the code' : 'a file';
}
const SKILL_WORDS = { learn: 'Learning this project', connect: 'Finding how the projects connect', continue: 'Finding where work stopped', start: 'Starting a new plan', plan: 'Working on the plan', test: 'Preparing a quick trial', sprint: 'Starting to build', evaluate: 'Starting a review', handoff: 'Saving notes for next time' };
/** One step in everyday words. The exact file name is kept apart, in `detail`. */
export function describe(tool, d, child) {
  const kind = toolKind(tool);
  if (tool === 'Skill') return SKILL_WORDS[/^roxas:(\w+)$/.exec(d || '')?.[1]] || `Following a guide: ${d || 'a skill'}`;
  if (tool === 'SubagentHandback') return 'Reporting back';
  if (kind === 'read') return tool === 'Read' ? `Reading ${fileKind(d)}` : 'Searching the project';
  if (kind === 'write') return tool === 'Write' ? `Writing ${fileKind(d)}` : `Changing ${fileKind(d)}`;
  if (kind === 'run') return d || 'Running a command';
  if (kind === 'web') return tool === 'WebFetch' ? 'Reading a web page' : 'Searching the web';
  if (kind === 'delegate') { const r = roleOf(child); return `Asking ${r === 'guest' ? 'a helper' : `the ${ROLES[r].name.toLowerCase()}`}${d ? `: ${d}` : ' for help'}`; }
  return `Using ${(tool || 'a tool').replace(/^mcp__.*__/, '').replace(/[_-]/g, ' ')}`;
}

// Silim, the lead, is always there. The first chat that shows activity takes his place, so he never stands twice for one chat.
const resting = (last = 0) => ({ id: 'lead', session: '', role: 'orchestrator', type: 'main chat', project: '', model: '', task: '', doing: 'Waiting for you', detail: '', stage: '', state: 'idle', calls: 0, fails: 0, start: 0, last, end: 0 });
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
      model: '', task: '', doing: main ? 'Listening' : 'Waking up', detail: '', stage: main ? '' : stageOf(roleOf(ev.k)), state: main ? 'idle' : 'working', calls: 0, fails: 0, start: ev.t, last: ev.t, end: 0 };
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
  if (!a) return { project: '', doing: 'Waiting for you', detail: '', last: '', stage: '' };
  const helpers = [...w.agents.values()].filter(x => x.session === a.session && x.role !== 'orchestrator' && !x.end);
  const doing = a.state !== 'working' && helpers.length ? `Waiting for ${helpers.length === 1 ? 'a helper' : `${helpers.length} helpers`}: ${helpers.map(x => x.task || x.doing).join(', ')}` : a.doing;
  const newest = helpers.filter(x => x.stage).sort((x, y) => y.last - x.last)[0];
  const stage = newest ? newest.stage : a.state === 'working' ? a.stage : ''; // no stage while it is your turn
  // Once a helper is at work, its steps say more than "Asking the builder" does.
  if (a.state === 'working' && a.asked && newest?.calls) return { project: a.project, doing: `${whoIs(newest)}: ${newest.doing}`, detail: newest.detail, last: a.step, stage };
  return { project: a.project, doing, detail: doing === a.doing && a.state === 'working' ? a.detail : '', last: a.step && a.step !== doing ? a.step : '', stage };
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
    a.state = 'done'; a.end = ev.t; a.doing = 'Finished'; a.detail = ''; w.finished++;
    log(w, ev, a, `${whoIs(a)} finished${a.task ? `: ${a.task}` : ''}`);
    return { kind: 'finish', id: a.id };
  }
  // Hooks run side by side, so a tool event can land just after its agent finished.
  if (!main && w.agents.get(ev.a)?.end) return null;
  const a = agent(w, ev, main);
  if (ev.e === 'PreToolUse') {
    a.state = 'working'; a.calls++; w.calls++;
    a.doing = a.step = describe(ev.tool, ev.d, ev.child);
    a.detail = ['read', 'write'].includes(toolKind(ev.tool)) && ev.d ? ev.d : '';
    a.asked = toolKind(ev.tool) === 'delegate';
    a.stage = stageOf(a.role, ev.tool, ev.d) || a.stage;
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
    log(w, ev, a, `${whoIs(a)} hit a problem while: ${a.step || 'working'}`);
    return { kind: 'fail', id: a.id };
  }
  if (main && ev.e === 'UserPromptSubmit') { a.state = 'working'; a.doing = 'Thinking'; a.detail = ''; a.asked = false; return { kind: 'prompt', id: a.id }; }
  if (main && ev.e === 'Stop') { a.state = 'idle'; a.doing = 'Waiting for you'; a.detail = ''; return { kind: 'rest', id: a.id }; }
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
