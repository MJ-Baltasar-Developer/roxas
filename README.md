# Roxas

A Claude Code plugin for building software document-first. An idea starts as a nobody and becomes its own thing, one chapter at a time.

## The process

| Step | Command | You approve |
| --- | --- | --- |
| Join an existing repo | `/roxas:learn` | Shared or private code map |
| Map connected repos | `/roxas:connect` | Which repos belong together |
| Pick up earlier work | `/roxas:continue` | The next step |
| Chapter 1: Problem | `/roxas:start` | Problem and scope |
| Chapters 2 and 3: Related work, Methodology | `/roxas:plan` | The plan, before any project code |
| Testing ground | `/roxas:test` | Keep, change, or drop the prototype |
| Chapter 4: Results | `/roxas:sprint` | The sprint |
| Chapter 5: Evaluation | `/roxas:evaluate` | What happens next |
| Continue on another laptop | `/roxas:handoff` | The commit and push |
| One PDF of all chapters | `/roxas:pdf` | |
| Suggested skills | `/roxas:setup` | Which packs to install |
| Live 3D view | `/roxas:world` | |

Small fixes skip the chapters, and existing projects do not need them at all. Each project keeps its documents in `docs/roxas/`.

## Roxas leads

In a project he has learned, the main chat takes the role of Roxas: he knows the maps, picks the right helper, checks its work, and reports to you. In other code projects he only says once per new session that he is there. He adds to Claude Code's normal instructions and never replaces your `CLAUDE.md`, skills, commands, or hooks. To turn the role off, set the environment variable `ROXAS_LEAD=off`.

## Install

Needs Claude Code, Node.js 22 or later, and git. The PDF step also needs Edge, Chrome, or Chromium.

```bash
claude plugin marketplace add MJ-Baltasar-Developer/roxas
claude plugin install roxas@roxas
```

Then start a new session and run `/roxas:setup`. To update later: `claude plugin marketplace update roxas`, then `claude plugin update roxas@roxas`. Raise `version` in `.claude-plugin/plugin.json` with each release, or updates will not be picked up.

## Joining an existing project

Run `/roxas:learn`, or `/roxas:learn <area>` to focus. A script collects the facts, scouts read the parts that matter, and the result is a short map in `docs/roxas/00-codebase.md`: how to run it, how it fits together, the team's own rules, and what to be careful with. Later sessions read the map instead of exploring again, and running it again updates only what changed. It changes no project code.

It also lists the instructions, Claude Code memory, skills, commands, agents, hooks, and plugins already in use, and records which of them lead each step. Yours always win; Roxas fills the gaps. Memory is treated as notes to check, and is never changed.

Maps are private by default, through git's own exclude file. Ask for a shared map to commit it for the team.

## Connected repos

`/roxas:connect` maps how several repos depend on each other. The map stays in `~/.roxas/groups` on that computer, outside every repo. `/roxas:continue` then reads the unfinished work in all of them and tells you what comes next. Neither changes a repo.

## Agents and models

| Agent | Model | Job |
| --- | --- | --- |
| Roxas (the main chat) | Your choice (Opus suggested) | Talks with you, plans, checks the work |
| scout | Sonnet | Maps one area of an existing codebase |
| researcher | Sonnet | One cited answer per question |
| builder | Sonnet, then Opus if stuck | One task with tests |
| writer | Sonnet | Long chapters |
| formatter | Haiku | Mechanical formatting |
| evaluator | Opus | Independent review, with no editing tools |

Change a model in `agents/<name>.md`.

## The 3D world

The world opens by itself when you start or resume a session in a project Roxas has learned or started. It does not open a second page, and it stays closed in cloud and `claude -p` runs. To turn this off, set the environment variable `ROXAS_WORLD=off`.

`/roxas:world` opens the local page by hand. Your main chat appears as Silim, an original character named after *takipsilim*, twilight. While he waits for you he sits at the island's edge with a chili ice cream. When you send a message he swaps his bomber jacket for work gear and goes to the clock tower, and he carries a lantern when helpers are out. Each subagent arrives gray, walks to its workplace, and gains color as it works. `/roxas:world demo` plays a sample.

- The island has its own life: a train, birds, clouds, falling leaves, fireflies, and a cat. With reduced motion turned on in your system, these stay still.
- The music is original and made in the browser as it plays. It starts at your first click, and fills in as more agents work. The panel has a switch and a volume control, and remembers both.
- It listens on `127.0.0.1` only, and uses no tokens.
- Hooks record activity only while it is open: agent names, models, tool names, file names, project folder name, and short task labels. Never prompts, commands, or file contents.
- The activity record is in `~/.roxas` and is deleted when the world closes normally. Your connected-repo maps, also there, are kept.

## Suggested skills

`catalog/skills.json` lists them in packs, pinned to exact commits. They are third-party code, so look at what you install. To update a skill, review the new version and change its `ref`.

## Development

```bash
node --test tests/
claude plugin validate . --strict
claude --plugin-dir .
```

See [NOTICE.md](NOTICE.md) for credits. This is a personal project, not connected to any game or publisher.
