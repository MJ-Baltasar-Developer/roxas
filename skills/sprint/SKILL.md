---
name: sprint
description: Build approved sprint tasks with tests, then record evidence in Chapter 4 (Results).
argument-hint: "[task numbers, or empty for the next ones]"
disable-model-invocation: true
---

# Sprint: build and record

Tasks: $ARGUMENTS

1. Read `docs/roxas/STATUS.md`. If Chapter 3 is not ticked, stop and point to `/roxas:plan`. Follow its Lessons.
2. Pick the given tasks, or the next ones whose blockers are done. Confirm the sprint goal in one line. Set each task's `Status:` to `doing` when it starts.
3. Give each task to a `roxas:builder` subagent with the task file path, the parts of Chapter 3 it needs, and any Lessons that fit the task. Do a very small task yourself instead.
   Run builders in parallel only when their files do not overlap, each with worktree isolation.
4. If a builder fails twice on the same problem, retry once with the `opus` model and include what was already tried. If that fails, bring it to the user.
5. Check the work yourself: read the diff and run the project's tests, type check, and build. An agent saying "done" is not evidence.
6. Set finished tasks to `done`. Add a sprint entry to `04-results.md`: the commands run, the real output numbers, what failed, what changed from the plan.
7. Show the result and how to try it. Ask the user to accept the sprint. Commit only when the user asks.
8. Update `STATUS.md`. Point to `/roxas:evaluate`.

## Small fixes
A bug fix or tweak that changes no scope or design skips the chapters: fix it, test it, and add one line under "Small fixes" in `04-results.md`.
