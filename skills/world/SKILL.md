---
name: world
description: Open the 3D world that shows Roxas and its subagents working live.
argument-hint: "[demo | stop]"
disable-model-invocation: true
---

# World

Option: $ARGUMENTS

- **Default:** run `node "${CLAUDE_PLUGIN_ROOT}/world/server.mjs" --project . --open` as a background command. It prints a local address. Give it to the user.
- **`demo`:** add `--demo` to show a scripted sample run. Tell the user it is not real activity.
- **`stop`:** run `node "${CLAUDE_PLUGIN_ROOT}/world/server.mjs" --stop`.

The world also opens by itself at session start in a project Roxas has learned or started, unless `ROXAS_WORLD=off` is set.

The world runs only on this computer and uses no tokens while open. It records agent names, models, tool names, file names, and short task labels, not prompts, file contents, or commands. It records only while it is open, and closes itself after 30 minutes with no browser connected.
