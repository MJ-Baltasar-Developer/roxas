---
name: continue
description: Pick up earlier work. Finds what was being done, what is half done, and what comes next, across connected repos.
argument-hint: "[what you remember, or a repo]"
disable-model-invocation: true
---

# Continue earlier work

Hint from the user: $ARGUMENTS

Only read until the user picks the next step.

1. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/where.mjs" .` for branches, uncommitted files, stashes, and latest commits. In a connected group it covers every repo.
2. Read the notes that fit: the project's own status, plan, or ticket files, `docs/roxas/STATUS.md` or `HANDOFF.md`, the group's `MAP.md`, and the memory files whose descriptions match. Your memory index is already loaded; open only the notes that matter.
3. For each unfinished piece, read its diff, not only the commit titles. Use the user's own commits to tell their work from a teammate's.
4. Compare the notes with git. When they disagree, git shows what happened; say which note is out of date.
5. Report briefly:
   - **Was doing:** the goal, and the evidence for it.
   - **Done:** what is finished, and whether it was tested.
   - **Half done:** by repo, with file links, including anything not committed or not pushed.
   - **Next:** one recommended step, and what else to check in the connected repos.
   - **Due:** items under Later in `STATUS.md` whose date or event has come. Compare dates with today and events with git. Leave this out if nothing is due.
   - **Not sure:** what you could not tell. Never fill a gap with a guess stated as fact.
6. Ask the user to confirm or correct the next step, then do it the way this project already works.

Counts to push and pull are as old as the last fetch. Offer to fetch if it matters. Do not switch branches, apply a stash, or discard anything without being asked.
