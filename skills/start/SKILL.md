---
name: start
description: Start a project or feature the Roxas way. Interviews the user, then writes Chapter 1 (Problem).
argument-hint: "[what you want to build]"
disable-model-invocation: true
---

# Start: Chapter 1, the problem

Idea from the user: $ARGUMENTS

1. If `docs/roxas/STATUS.md` exists, read it. If a project is already under way, say where it stands and ask whether this is a new feature or a continuation. Never overwrite a finished chapter.
2. If the repo already has code but no `docs/roxas/00-codebase.md`, suggest `/roxas:learn` first. If the map exists, read it.
   If the repo has other planning docs, skim their headings and reuse what is there. Do not ask what they already answer.
3. Interview the user in the main chat. Use the `grilling` skill if it is installed. Otherwise ask in rounds: number each question, give your recommended answer, and wait. Look up facts yourself; only decisions go to the user.
   Cover: who has the problem, what happens today, what success looks like and how to measure it, what is out of scope, platform and budget limits.
4. Create `docs/roxas/` from the templates in `${CLAUDE_PLUGIN_ROOT}/templates/`: `STATUS.md` and `01-problem.md`. Fill in Chapter 1. Mark guesses as assumptions.
5. Show a short summary and ask the user to approve the problem and scope.
6. On approval, tick Chapter 1 in `STATUS.md` and point to `/roxas:plan`.

Write no project code in this step.
