<div align="center">

<img src="docs/images/logo.svg" width="128" alt="Roxas logo: a parol, the Filipino star lantern, glowing over a bay at sunset">

# Roxas

**A Claude Code plugin that learns your project first, then helps you build it.**

![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-1f6f78)
![Node.js 22 or later](https://img.shields.io/badge/Node.js-22%2B-e8803a)
![License: MIT](https://img.shields.io/badge/license-MIT-4b2a5e)

[Install](#install) · [Quick start](#quick-start) · [Commands](#commands) · [3D world](#the-3d-world) · [Privacy](#privacy)

</div>

<div align="center">

[![Moving preview of the Roxas island at sunset: Silim waits by the water, builders work at the forge, and notes are saved at the lighthouse](docs/video/preview.webp)](docs/video/roxas-launch.mp4)

**[Watch the video](docs/video/roxas-launch.mp4)** (43 seconds, with music). It shows sample activity.

</div>

## What it does

- **Learns existing projects.** It maps the code and the way your team already works, including instructions, memory, skills, commands, and hooks. Your own steps always come first.
- **Connects repos.** It maps how several repos depend on each other, so you know what else to check when one changes.
- **Picks up where you left off.** It finds unfinished work across those repos and suggests the next step.
- **Plans before building.** For new work, it goes from problem to plan to tested sprints to an independent review. You approve each stage.
- **Remembers for next time.** One page keeps what is finished, what comes next, and what not to try again, so a new chat can carry on.
- **Shows the work live.** A local 3D island shows each helper and what it is doing, in everyday words.

## Install

You need [Claude Code](https://code.claude.com/docs), Node.js 22 or later, and git. PDF export also needs Edge, Chrome, or Chromium.

```bash
claude plugin marketplace add MJ-Baltasar-Developer/roxas
claude plugin install roxas@roxas
```

Start a new Claude Code session, then run `/roxas:setup` to choose optional skills.

<details>
<summary><b>Update to a newer version</b></summary>

```bash
claude plugin marketplace update roxas
claude plugin update roxas@roxas
```

Restart Claude Code afterwards. If the 3D world is open, close it first with `/roxas:world stop`.

</details>

## Quick start

| You want to | Run |
| --- | --- |
| Understand an existing project | `/roxas:learn` |
| Work across several repos | `/roxas:learn` in each one, then `/roxas:connect` |
| Continue earlier work | `/roxas:continue` |
| Build something new | `/roxas:start`, then `/roxas:plan` and `/roxas:sprint` |

## Commands

### Understand and continue

| Command | What it does | You decide |
| --- | --- | --- |
| `/roxas:learn` | Maps a project and its existing workflow | Whether the map is private or shared |
| `/roxas:connect` | Maps how repos depend on each other | Which repos belong together |
| `/roxas:continue` | Finds unfinished work | The next step |
| `/roxas:handoff` | Writes what was built and what comes next, for another session, laptop, or agent. Once a project has the page, Roxas also updates it when work is finished | Whether to commit and push it |

### Plan and build

| Command | What it does | You decide |
| --- | --- | --- |
| `/roxas:start` | Chapter 1: the problem | The problem and scope |
| `/roxas:plan` | Chapters 2 and 3: research and plan | The plan, before any project code |
| `/roxas:test` | Builds a throwaway prototype to answer one question | Keep, change, or drop it |
| `/roxas:sprint` | Chapter 4: builds with tests and records the results | Whether to accept the sprint |
| `/roxas:evaluate` | Chapter 5: independent review | What happens next |

### Tools

| Command | What it does |
| --- | --- |
| `/roxas:world` | Opens the 3D world. Add `demo` for a sample, or `stop` to close it |
| `/roxas:pdf` | Combines the chapters into one PDF |
| `/roxas:setup` | Shows and installs optional skill packs |

Chapters are optional. Small fixes and existing projects do not need them. Project documents are kept in `docs/roxas/`. The status page there also keeps up to five lessons from past reviews, which later plans and sprints follow, and a list of work for later.

## How it works

In a project Roxas has learned, your main chat becomes the lead. It reads the maps, gives larger tasks to the right helper, checks the work, and reports to you. It adds to Claude Code's normal instructions and does not replace your `CLAUDE.md`, skills, commands, or hooks.

| Agent | Model | Job |
| --- | --- | --- |
| Lead (your main chat) | Your choice, Opus suggested | Talks with you, plans, and checks the work |
| Scout | Sonnet | Maps one area of a codebase |
| Researcher | Sonnet | Answers one question, with sources |
| Builder | Sonnet, then Opus if stuck | Builds one task, with tests |
| Writer | Sonnet | Writes long documents |
| Formatter | Haiku | Tidies formatting |
| Evaluator | Opus | Reviews independently, with no editing tools |

To change a model, edit `agents/<name>.md`.

<details>
<summary><b>More about project maps</b></summary>

- `/roxas:learn` writes a short map to `docs/roxas/00-codebase.md`: how to run the project, how it fits together, its rules, and what to be careful with. Add an area, such as `/roxas:learn payments`, to focus on it.
- Running it again updates only what changed. It does not change project code.
- Claude Code memory is treated as notes to check against the code. It is never edited.
- Maps are private by default, using git's own exclude file. Ask for a shared map if your team should have it.
- Maps of connected repos stay in `~/.roxas/groups` on your computer, outside every repo.

</details>

<details>
<summary><b>More about optional skills</b></summary>

`/roxas:setup` offers packs for every project, websites, research, large codebases, and 2D game art. They are listed in `catalog/skills.json` and pinned to exact commits. They are third-party code, so look at what you install. With the website pack, `/roxas:evaluate` also checks changed screens for problems such as missing labels. To update one, review the new version and change its `ref`.

</details>

## The 3D world

The world opens by itself when you start or resume a session in a project Roxas knows. You can also open it with `/roxas:world`.

The island sits in a bay at sunset, inspired by Manila Bay. It has nipa-roofed huts, a jeepney on the ring road, bangka boats, fiesta flags, and star lanterns called *parol*.

![The Roxas island at rest: Silim sits by the water with a cup of taho](docs/images/resting.png)

**What it tells you**

![The Roxas island with sample activity: two builders at the forge, Silim by the lighthouse, and a panel that shows the Build stage](docs/images/working.png)

- **What is happening now**, in everyday words, such as "Builder: Changing a screen". The exact file name is in small print.
- **Which stage the work is in:** Understand, Plan, Build, Check, or Remember. The stage is worked out from the steps Roxas sees, so treat it as a good guess. When it is your turn, it says so.
- **What Roxas remembers:** the next step and what not to try again, from the project's `STATUS.md`.
- **How it works:** press **Show me how it works** for a short tour of the five stages.

Your main chat appears as **Silim**, an original character named after *takipsilim*, the Filipino word for twilight. He sits by the water with a cup of taho while he waits for you, and puts on his salakot, a woven hat, when there is work to do. After ten quiet minutes, or when you close the chat, he falls asleep beside his lantern until you return. Other chats leave the island when you close them. His helpers wear woven hats with a band in their role's color, and carry a tool for their job. They arrive gray and gain color as they work. Visitors, such as Claude Code's built-in agents, come without hats. The lighthouse turns its light toward the helper that moved last.

The soundtrack is original: six pieces, composed anew each time they play and shuffled so they do not loop. It starts at your first click, fills in as more helpers work, and has volume and Next controls. If your system asks for reduced motion, the scenery stays still.

Click a place, such as the Forge or the Library, to fly there. You see who is working, what they are doing, and what the place is for. The camera drifts slowly around the island by itself, and a button in the panel can hold it still.

![A visit to the Forge: two builders at work, and a card describing the place](docs/images/forge.png)

*All screenshots show sample activity.*

## Privacy

- The world runs only on your computer, at `127.0.0.1`, and uses no tokens.
- It records activity only while it is open: agent names, models, tool names, file names, the name of the project folder being worked in, and short labels for tasks and steps, such as "Run the tests". It never records prompts, commands, or file contents.
- The panel also reads the project's own `docs/roxas` pages to show its progress, next step, and what not to try again. Keep that in mind when you share your screen.
- That record is deleted when the world closes normally. Maps of connected repos are kept.

## Settings

Set these as environment variables.

| Variable | Effect |
| --- | --- |
| `ROXAS_LEAD=off` | Your main chat does not take the lead role |
| `ROXAS_WORLD=off` | The world does not open by itself |

## Development

```bash
node --test tests/
claude plugin validate . --strict
claude --plugin-dir .
```

Raise `version` in `.claude-plugin/plugin.json` with each release, or installed copies will not update.

## Credits and license

Roxas is available under the [MIT License](LICENSE). See [NOTICE.md](NOTICE.md) for third-party credits.

This is an independent personal project. It is not affiliated with Anthropic or with any game or publisher.
