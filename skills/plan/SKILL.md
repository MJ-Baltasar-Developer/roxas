---
name: plan
description: Write Chapter 2 (Related work) and Chapter 3 (Methodology), including the spec and sprint tasks.
disable-model-invocation: true
---

# Plan: Chapters 2 and 3

Read `docs/roxas/STATUS.md` and `01-problem.md`. If Chapter 1 is not ticked, stop and point to `/roxas:start`. Apply the Lessons in `STATUS.md` to the plan, and check whether anything under Later belongs in it.

## Chapter 2: related work
1. List the questions research must answer (usually 2 to 4): similar products, known approaches, technical limits.
2. Give each independent question to a `roxas:researcher` subagent, in parallel. One question is enough for one agent; do not spawn agents for things you can look up in a call or two.
3. Merge the findings into `02-related-work.md` using the template. Every outside claim needs a link. Never invent a source. End with the gap our project fills.

## Chapter 3: methodology
4. Write `03-methodology.md` from the template: stack with reasons, architecture, data, test points, risks, out of scope. Settle open decisions with the user.
5. Add diagrams where they explain more than text. Use `archify` if it is installed and save an SVG or PNG in `docs/roxas/img/` so it also appears in the PDF. Do not offer explainer pages.
6. Split the work into sprint tasks in `docs/roxas/tasks/NN-slug.md`, from the task template. Each task is a thin slice that works end to end, can be checked on its own, fits one agent session, and lists what blocks it.
7. Name the riskiest unknown. If a small prototype could settle it, recommend `/roxas:test` before the first sprint.
8. Show the task list and the main decisions. Ask the user to approve the plan.
9. On approval, tick Chapters 2 and 3 in `STATUS.md`.

**No project code before this approval.** Prototypes from `/roxas:test` are the only exception.
