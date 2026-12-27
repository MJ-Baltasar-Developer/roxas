// A scripted sample run for ?demo=1. Not real activity.
const s = 'demo', O = 'claude-opus-5-6', S = 'claude-sonnet-5-6', H = 'claude-haiku-5-5';
const main = (e, x = {}) => ({ e, s, m: O, p: 'demo', ...x });
const sub = (a, k, m, e, x = {}) => ({ e, s, a, k: `roxas:${k}`, m, p: 'demo', ...x });
const send = (k, d) => main('PreToolUse', { tool: 'Agent', child: `roxas:${k}`, d });
const steps = [
  // Understand: the notes first, then the code
  [0, main('UserPromptSubmit')], [1200, main('PreToolUse', { tool: 'Read', d: 'STATUS.md' })],
  [1800, send('scout', 'Find how the shop adds up prices')], [200, sub('s1', 'scout', S, 'SubagentStart')],
  [1500, sub('s1', 'scout', S, 'PreToolUse', { tool: 'Grep' })], [1500, sub('s1', 'scout', S, 'PreToolUse', { tool: 'Read', d: 'cart.js' })], [1600, sub('s1', 'scout', S, 'SubagentStop')],
  // Plan: facts, then the written plan
  [900, main('PreToolUse', { tool: 'Skill', d: 'roxas:plan' })],
  [900, send('researcher', 'How do other shops show discounts?')], [200, sub('r1', 'researcher', S, 'SubagentStart')],
  [1500, sub('r1', 'researcher', S, 'PreToolUse', { tool: 'WebSearch' })], [1500, sub('r1', 'researcher', S, 'PreToolUse', { tool: 'WebFetch' })], [1400, sub('r1', 'researcher', S, 'SubagentStop')],
  [600, send('writer', 'Write the plan for discount codes')], [200, sub('w1', 'writer', S, 'SubagentStart')],
  [1500, sub('w1', 'writer', S, 'PreToolUse', { tool: 'Write', d: '03-methodology.md' })], [1800, sub('w1', 'writer', S, 'SubagentStop')],
  // Your turn: nothing is built until the plan is approved
  [800, main('Stop')], [3500, main('UserPromptSubmit')],
  // Build: two small pieces side by side
  [900, main('PreToolUse', { tool: 'Skill', d: 'roxas:sprint' })],
  [700, send('builder', 'Add the discount code box')], [200, sub('b1', 'builder', S, 'SubagentStart')],
  [600, send('builder', 'Take the discount off the total')], [200, sub('b2', 'builder', S, 'SubagentStart')],
  [1300, sub('b1', 'builder', S, 'PreToolUse', { tool: 'Write', d: 'discount.test.js' })], [1000, sub('b2', 'builder', S, 'PreToolUse', { tool: 'Write', d: 'total.test.js' })],
  [1200, sub('b1', 'builder', S, 'PreToolUse', { tool: 'Edit', d: 'checkout.html' })], [1000, sub('b2', 'builder', S, 'PreToolUse', { tool: 'Edit', d: 'total.js' })],
  [1200, sub('b2', 'builder', S, 'PreToolUse', { tool: 'Bash', d: 'Run the tests' })], [800, sub('b2', 'builder', S, 'PostToolUseFailure', { tool: 'Bash' })],
  [1200, sub('b2', 'builder', S, 'PreToolUse', { tool: 'Edit', d: 'total.js' })], [900, sub('b1', 'builder', S, 'PreToolUse', { tool: 'Bash', d: 'Run the tests' })],
  [900, sub('b2', 'builder', S, 'PreToolUse', { tool: 'Bash', d: 'Run the tests again' })], [1100, sub('b1', 'builder', S, 'SubagentStop')], [900, sub('b2', 'builder', S, 'SubagentStop')],
  // Check: someone who did not build it
  [900, main('PreToolUse', { tool: 'Bash', d: 'Run all the tests' })],
  [1400, send('evaluator', 'Review the discount codes')], [200, sub('e1', 'evaluator', O, 'SubagentStart')],
  [1500, sub('e1', 'evaluator', O, 'PreToolUse', { tool: 'Read', d: '03-methodology.md' })], [1500, sub('e1', 'evaluator', O, 'PreToolUse', { tool: 'Read', d: 'total.js' })],
  [1500, sub('e1', 'evaluator', O, 'PreToolUse', { tool: 'Bash', d: 'Try a code that has expired' })], [1700, sub('e1', 'evaluator', O, 'SubagentStop')],
  // Remember: notes for the next chat
  [800, main('PreToolUse', { tool: 'Skill', d: 'roxas:handoff' })], [1600, main('PreToolUse', { tool: 'Write', d: 'STATUS.md' })], [3000, main('Stop')],
];
export const demoProject = { name: 'Sample shop', chapters: ['Problem', 'Related work', 'Methodology', 'Results', 'Evaluation'].map((title, i) => ({ n: i + 1, title, done: i < 3 })), tasks: { todo: 2, doing: 2, done: 2 }, phase: 'Adding discount codes', task: '',
  next: 'Let people use a discount code at checkout.', avoid: ['Pop-ups that offer a discount: shoppers closed the page.', 'Two codes on one order: the total could fall below zero.'] };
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
