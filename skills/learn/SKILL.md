---
name: learn
description: Learn an existing repo and write a checked code map, so new developers and new sessions can work in it safely.
argument-hint: "[area or task to focus on]"
disable-model-invocation: true
---

# Learn an existing project

Focus: $ARGUMENTS

This workspace was here first. Learn its ways; do not bring your own. Change no project code in this step.

1. If `docs/roxas/00-codebase.md` exists, read it and run `git diff --stat <mapped commit>..HEAD`. Update only the parts that changed, then go to step 6.
2. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan.mjs" .` for the facts: size, folders, manifests, scripts, docs, CI, and most-changed files. Do not list or read the whole repo yourself.
3. Read the repo's own guides first: README, CONTRIBUTING, CLAUDE.md or AGENTS.md, architecture docs. Treat them as claims to check, because docs go stale.
4. Explore by size:
   - Under about 150 code files: read the entry points and main modules yourself.
   - Larger: split it into 2 to 4 areas and send one `roxas:scout` per area, in parallel. Give each its folders and its questions. If there is a focus, cover that area deeply and the rest lightly.
   - Very large or tangled: mention that the optional `codebase` pack in `/roxas:setup` can draw an interactive map, at a token cost.
5. Find out what really works. Ask before installing dependencies or running project code you have not seen, since that runs other people's scripts. Then run the test, type check, and build commands. Record each as **verified** with its result, or **not run**.
6. Write `docs/roxas/00-codebase.md` from `${CLAUDE_PLUGIN_ROOT}/templates/00-codebase.md`. Keep it under two pages. Point to `path:line` instead of copying code. Mark guesses as guesses. Record names of required environment variables, never values. Open a few of the cited places to check them.
7. Ask whether the map is **shared** (committed for the team) or **private** (add `docs/roxas/` to `.git/info/exclude`, so it never shows in the team's git status). Claude Code protects that file, so the edit needs the user's permission; if it is refused, give them the line to add and do not work around it. Skip the question if the user already said. Do not commit without being asked.
8. Tell the user, in short: what the project is, how to run it, the three files to read first, the rules to respect, what looked risky or outdated, and one small safe first task.

For new work after this, use `/roxas:start` for a feature. If the team already has its own specs, tickets, or review process, follow that and link to it instead of making a second set of documents.
