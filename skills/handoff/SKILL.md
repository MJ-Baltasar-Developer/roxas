---
name: handoff
description: Write what was built, what is half done, and what comes next, so a new session, another laptop, or another agent such as Antigravity can continue. Use when a piece of work is finished and checked, or when the user is stopping. Not after questions or when nothing changed.
argument-hint: "[what the next session will do]"
---

# Handoff

Next session: $ARGUMENTS

The reader has not seen this chat and may be a different tool. Write so they can start from the page alone.

1. Choose the page. If `docs/roxas/STATUS.md` exists, update it. If not, use `HANDOFF.md` at the project root, with the same sections but no phase, chapters, or evaluated commit. Do not create `STATUS.md` here, because that turns on the full Roxas workflow. The template is `${CLAUDE_PLUGIN_ROOT}/templates/STATUS.md`.
2. Rewrite it to one page. Point to files instead of repeating them.
   Include: date and time, branch, last commit, what was built and how it was checked, what is half done, what was tried and dropped and why, decisions waiting on the user, the exact next step, and the commands to run and test the project, or a link to them.
   Carry over the Lessons and Later lists. Remove a Later item only when it is done or the user dropped it. Add missing sections to older pages.
3. Check every claim against `git status` and `git log`. Say "not tested" where that is true. List uncommitted and unpushed work, because the other laptop will not have it.
4. List anything git does not carry that the next machine needs, such as `.env` files. Give names only, never the values.
5. Leave out secrets and personal details.
6. Make sure other agents find it. If the root `AGENTS.md` does not mention the page, offer to add this line, creating the file if needed. Never change the rest of the file:
   `Before project work, read <page>. It says what was built and what comes next. Update it when you finish a piece of work.`
7. Tell the user it must be committed and pushed to reach the other laptop, and ask whether to do that. If you ran this without being asked, keep the report to one or two lines.
