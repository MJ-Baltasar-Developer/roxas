---
name: connect
description: Map how several connected repos depend on each other, kept privately on this computer.
argument-hint: "[group name and repo folders]"
disable-model-invocation: true
---

# Connect repos

Group and folders: $ARGUMENTS

Change nothing inside the repos in this step.

1. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/connect.mjs" show .` to see if this folder already has a group. If it does, update its map instead of starting over.
2. If the folders are not given, look for git repos next to this one and in its docs, compose files, and submodules. Show the list and ask which ones belong together. Never add a repo the user did not pick.
3. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/connect.mjs" links <repo> <repo> ...`. It finds links by package and repo name only. Open the files it cites, because a shared word is not proof of a link.
4. Look for the links names cannot show: web API calls and routes, shared databases and tables, queues and events, shared files, sign-in, copied types, and deploy order. Search both sides. For more than two or three repos, send one `roxas:scout` per repo, in parallel, and ask what it offers to others and what it uses from others.
5. Save the group: `node "${CLAUDE_PLUGIN_ROOT}/scripts/connect.mjs" save "<group name>" <repo> <repo> ...`. It prints a private folder in `~/.roxas`.
6. Write `MAP.md` in that folder from `${CLAUDE_PLUGIN_ROOT}/templates/group-map.md`. Each link needs `path:line` on both sides, or the word "guess". Never write secret values, client data, or personal details.
7. Tell the user, in short: what each repo does, the links that break most easily, what you could not confirm, and which repos have no code map yet (`/roxas:learn` in each).

The map stays on this computer. Do not commit it or copy it into a repo unless the user asks.
