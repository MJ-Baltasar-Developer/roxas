// A scripted sample run for ?demo=1. Not real activity.
const s = 'demo', O = 'claude-opus-5-6', S = 'claude-sonnet-5-6', H = 'claude-haiku-5-5';
const main = (e, x = {}) => ({ e, s, m: O, p: 'demo', ...x });
const sub = (a, k, m, e, x = {}) => ({ e, s, a, k: `roxas:${k}`, m, p: 'demo', ...x });
const send = (k, d) => main('PreToolUse', { tool: 'Agent', child: `roxas:${k}`, d });
const steps = [
  [0, main('UserPromptSubmit')], [900, main('PreToolUse', { tool: 'Read', d: 'STATUS.md' })],
  [1000, send('researcher', 'Compare similar apps')], [200, sub('r1', 'researcher', S, 'SubagentStart')],
  [500, send('researcher', 'Check storage limits')], [200, sub('r2', 'researcher', S, 'SubagentStart')],
  [1200, sub('r1', 'researcher', S, 'PreToolUse', { tool: 'WebSearch' })], [900, sub('r2', 'researcher', S, 'PreToolUse', { tool: 'WebFetch' })],
  [1100, sub('r1', 'researcher', S, 'PreToolUse', { tool: 'WebFetch' })], [900, sub('r2', 'researcher', S, 'PreToolUse', { tool: 'Read', d: 'storage.ts' })],
  [1200, sub('r1', 'researcher', S, 'SubagentStop')], [900, sub('r2', 'researcher', S, 'SubagentStop')],
  [900, send('writer', 'Draft Chapter 2')], [200, sub('w1', 'writer', S, 'SubagentStart')],
  [900, sub('w1', 'writer', S, 'PreToolUse', { tool: 'Write', d: '02-related-work.md' })],
  [700, send('builder', 'Task 01: savings goals')], [200, sub('b1', 'builder', S, 'SubagentStart')],
  [700, send('builder', 'Task 02: goal chart')], [200, sub('b2', 'builder', S, 'SubagentStart')],
  [800, sub('b1', 'builder', S, 'PreToolUse', { tool: 'Write', d: 'goals.test.ts' })], [600, sub('b2', 'builder', S, 'PreToolUse', { tool: 'Read', d: 'Charts.tsx' })],
  [700, sub('w1', 'writer', S, 'SubagentStop')], [500, send('formatter', 'Tidy Chapter 2')], [200, sub('f1', 'formatter', H, 'SubagentStart')],
  [800, sub('b1', 'builder', S, 'PreToolUse', { tool: 'Bash' })], [500, sub('b1', 'builder', S, 'PostToolUseFailure', { tool: 'Bash' })],
  [700, sub('f1', 'formatter', H, 'PreToolUse', { tool: 'Edit', d: '02-related-work.md' })], [700, sub('b1', 'builder', S, 'PreToolUse', { tool: 'Edit', d: 'goals.ts' })],
  [700, sub('b2', 'builder', S, 'PreToolUse', { tool: 'Edit', d: 'GoalChart.tsx' })], [600, sub('f1', 'formatter', H, 'SubagentStop')],
  [900, sub('b1', 'builder', S, 'PreToolUse', { tool: 'Bash' })], [900, sub('b1', 'builder', S, 'SubagentStop')], [900, sub('b2', 'builder', S, 'SubagentStop')],
  [1000, send('evaluator', 'Review sprint 1')], [200, sub('e1', 'evaluator', O, 'SubagentStart')],
  [1000, sub('e1', 'evaluator', O, 'PreToolUse', { tool: 'Read', d: 'goals.ts' })], [1000, sub('e1', 'evaluator', O, 'PreToolUse', { tool: 'Bash' })],
  [1200, sub('e1', 'evaluator', O, 'PreToolUse', { tool: 'Grep' })], [1200, sub('e1', 'evaluator', O, 'SubagentStop')], [1500, main('Stop')],
];
export const demoProject = { name: 'Demo project', chapters: ['Problem', 'Related work', 'Methodology', 'Results', 'Evaluation'].map((title, i) => ({ n: i + 1, title, done: i < 3 })), tasks: { todo: 3, doing: 2, done: 1 }, phase: 'Sprint 1', task: '01: savings goals' };
export function playDemo(emit) {
  let i = 0, round = 0;
  const next = () => {
    if (i >= steps.length) { i = 0; round++; setTimeout(next, 6000); return; }
    const [, ev] = steps[i++];
    emit({ ...ev, t: Date.now(), a: ev.a && `${ev.a}-${round}` });
    setTimeout(next, steps[i]?.[0] ?? 0);
  };
  next();
}
