---
name: handoff
description: Update the one-page status file so a new session, or another laptop, can continue.
argument-hint: "[what the next session will do]"
disable-model-invocation: true
---

# Handoff

Next session: $ARGUMENTS

1. Rewrite `docs/roxas/STATUS.md` from the template. Keep it to one page. Point to files instead of repeating them.
   Include: date and time, branch, last commit, phase, what works, what is half done, decisions waiting on the user, the exact next step.
   Carry over the Lessons and Later lists. Remove a Later item only when it is done or the user dropped it.
2. Check every claim against `git status` and `git log`. List uncommitted and unpushed work, because the other laptop will not have it.
3. List anything git does not carry that the next machine needs, such as `.env` files. Give names only, never the values.
4. Leave out secrets and personal details.
5. Tell the user it must be committed and pushed to reach the other laptop, and ask whether to do that.
