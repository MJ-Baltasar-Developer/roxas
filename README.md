# Roxas

A Claude Code plugin for building software document-first. An idea starts as a nobody and becomes its own thing, one chapter at a time.

## The process

| Step | Command | You approve |
| --- | --- | --- |
| Join an existing repo | `/roxas:learn` | Shared or private code map |
| Chapter 1: Problem | `/roxas:start` | Problem and scope |
| Chapters 2 and 3: Related work, Methodology | `/roxas:plan` | The plan, before any project code |
| Testing ground | `/roxas:test` | Keep, change, or drop the prototype |
| Chapter 4: Results | `/roxas:sprint` | The sprint |
| Chapter 5: Evaluation | `/roxas:evaluate` | What happens next |
| Continue on another laptop | `/roxas:handoff` | The commit and push |
| One PDF of all chapters | `/roxas:pdf` | |
| Suggested skills | `/roxas:setup` | Which packs to install |
| Live 3D view | `/roxas:world` | |

Small fixes skip the chapters. Each project keeps its documents in `docs/roxas/`.

## Install

Needs Claude Code, Node.js 22 or later, and git. The PDF step also needs Edge, Chrome, or Chromium.

```bash
claude plugin marketplace add MJ-Baltasar-Developer/roxas
claude plugin install roxas@roxas
```

Then start a new session and run `/roxas:setup`. To update later: `claude plugin marketplace update roxas`, then `claude plugin update roxas@roxas`. Raise `version` in `.claude-plugin/plugin.json` with each release, or updates will not be picked up.

## Joining an existing project

Run `/roxas:learn`, or `/roxas:learn <area>` to focus. A script collects the facts, scouts read the parts that matter, and the result is a short map in `docs/roxas/00-codebase.md`: how to run it, how it fits together, the team's own rules, and what to be careful with. Later sessions read the map instead of exploring again, and running it again updates only what changed. It changes no project code. You choose whether the map is committed for the team or kept private.

## Agents and models

| Agent | Model | Job |
| --- | --- | --- |
| Main chat | Your choice (Opus suggested) | Talks with you, plans, checks the work |
| scout | Sonnet | Maps one area of an existing codebase |
| researcher | Sonnet | One cited answer per question |
| builder | Sonnet, then Opus if stuck | One task with tests |
| writer | Sonnet | Long chapters |
| formatter | Haiku | Mechanical formatting |
| evaluator | Opus | Independent review, with no editing tools |

Change a model in `agents/<name>.md`.

## The 3D world

The world opens by itself when you start or resume a session in a project that has `docs/roxas/STATUS.md`. It does not open a second page, and it stays closed in cloud and `claude -p` runs. To turn this off, set the environment variable `ROXAS_WORLD=off`.

`/roxas:world` opens the local page by hand. Each subagent arrives gray, walks to its workplace, and gains color as it works. `/roxas:world demo` plays a sample.

- The island has its own life: a train, birds, clouds, falling leaves, fireflies, and a cat. With reduced motion turned on in your system, these stay still.
- The music is original and made in the browser as it plays. It starts at your first click, and fills in as more agents work. The panel has a switch and a volume control, and remembers both.
- It listens on `127.0.0.1` only, and uses no tokens.
- Hooks record activity only while it is open: agent names, models, tool names, file names, project folder name, and short task labels. Never prompts, commands, or file contents.
- The record is in `~/.roxas` and is deleted when the world closes normally.

## Suggested skills

`catalog/skills.json` lists them in packs, pinned to exact commits. They are third-party code, so look at what you install. To update a skill, review the new version and change its `ref`.

## Development

```bash
node --test tests/
claude plugin validate . --strict
claude --plugin-dir .
```

See [NOTICE.md](NOTICE.md) for credits. This is a personal project, not connected to any game or publisher.
