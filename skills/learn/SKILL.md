---
name: learn
description: Learn an existing repo and write a checked code map, so new developers and new sessions can work in it safely.
argument-hint: "[area or task to focus on]"
disable-model-invocation: true
---

# Learn an existing project

Focus: $ARGUMENTS

This workspace was here first. Learn its ways; do not bring your own. Change no project code in this step.

1. If `docs/roxas/00-codebase.md` exists, read it and run `git diff --stat <mapped commit>..HEAD`. Update only the parts that changed, then go to step 7. Always do step 3 again, because the setup around the code changes too.
2. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan.mjs" .` for the facts: size, folders, manifests, scripts, docs, CI, and most-changed files. Do not list or read the whole repo yourself.
3. Learn how work is already done here. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/ways.mjs" .` to list the instructions, memory, skills, commands, agents, hooks, and plugins in use. It prints names and descriptions only.
   - Open the skills and commands that cover planning, building, testing, reviewing, or releasing, and the memory notes about this project.
   - Decide who leads each kind of work. **The existing way always wins.** Roxas only fills a step that nothing covers. If two existing ways disagree, ask the user.
   - Treat memory as notes: check each fact you rely on against the code, and say when one is out of date. Do not edit or delete memory or the existing setup.
4. Read the repo's own guides: README, CONTRIBUTING, CLAUDE.md or AGENTS.md, architecture docs. Treat them as claims to check, because docs go stale.
5. Explore by size:
   - Under about 150 code files: read the entry points and main modules yourself.
   - Larger: split it into 2 to 4 areas and send one `roxas:scout` per area, in parallel. Give each its folders and its questions. If there is a focus, cover that area deeply and the rest lightly.
   - Write a page `docs/roxas/areas/<area>.md` (under one page) for an area you covered deeply, and link it from the map. Leave the other areas for when someone works there, and list them under "Not read yet".
   - Very large or tangled: mention that the optional `codebase` pack in `/roxas:setup` can draw an interactive map, at a token cost.
6. Find out what really works. Ask before installing dependencies or running project code you have not seen, since that runs other people's scripts. Then run the test, type check, and build commands. Record each as **verified** with its result, or **not run**.
7. Write `docs/roxas/00-codebase.md` from `${CLAUDE_PLUGIN_ROOT}/templates/00-codebase.md`. Keep it under two pages. Point to `path:line` instead of copying code. Mark guesses as guesses. Record names of required environment variables, never values. Open a few of the cited places to check them.
8. The map is **private** unless the user asks to share it or `docs/roxas/` is already tracked. For a private map, add `docs/roxas/` to the exclude file that `git rev-parse --git-path info/exclude` names, so it never shows in the team's git status. Claude Code protects that file, so the edit needs the user's permission; if it is refused, give them the line to add and do not work around it. Before sharing a map, take out anything that came from memory or personal settings. Do not commit without being asked.
9. Tell the user, in short: what the project is, how to run it, the three files to read first, which existing steps stay in charge and which gaps Roxas can fill, what looked risky or outdated, what you did not read, and one small safe first task. If the project depends on other repos, suggest `/roxas:connect`.

Make no chapters or `STATUS.md` in this step; those are only for people who choose `/roxas:start`. If the team already has its own specs, tickets, or review process, follow that and link to it.
