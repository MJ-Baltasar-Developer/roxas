---
name: setup
description: Show the skills and plugins Roxas suggests, and install the packs the user picks.
argument-hint: "[core | web | research | codebase | games]"
disable-model-invocation: true
---

# Setup: suggested skills

Requested: $ARGUMENTS

1. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/setup.mjs" list` and show the user the packs, what each is for, and what is already installed.
2. Recommend `core`, plus only the packs this project needs. Each extra skill costs a little context in every session.
3. Ask which packs to install, and whether for this laptop (`global`) or this project (`project`). Suggest global for `core` and project for the rest. These are third-party skills: say so.
4. Preview with `node "${CLAUDE_PLUGIN_ROOT}/scripts/setup.mjs" install <pack> --scope <global|project> --dry-run`. After the user agrees, run it without `--dry-run`.
5. Run `list` again and report what was installed and what failed. New skills may need a new session to appear.

Install nothing the user did not pick.
