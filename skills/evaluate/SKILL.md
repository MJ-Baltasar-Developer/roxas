---
name: evaluate
description: Get an independent review of the sprint and write Chapter 5 (Evaluation).
argument-hint: "[commit or branch to compare against]"
disable-model-invocation: true
---

# Evaluate: Chapter 5

Compare against: $ARGUMENTS

1. Find the comparison point: the argument, or the commit recorded for the last evaluation in `STATUS.md`. If neither exists, ask.
2. Send one `roxas:evaluator` subagent the comparison point and the paths of Chapters 1, 3, 4 and the sprint's tasks. Do not tell it your opinion of the work.
   If the sprint changed screens and `unslop-anything` is installed (in the project's or the user's `.claude/skills`), also give it the full path of that skill's `scripts/detect.js` and the changed interface files, and ask for a screen check. If it is not installed, skip the check and say so. Do not install it yourself.
3. Check each serious finding against the code before you repeat it. Say which ones you rejected and why.
4. Write the entry in `05-evaluation.md` from the template: goal by goal against Chapter 1's success measures, findings, and a verdict of keep, fix, or drop.
5. Short retro: what slowed us down, which mistake a test or automated check could have caught, what used tokens for little value. Suggest at most three improvements.
6. Ask the user what happens next: fixes, another sprint, or done. Turn agreed fixes into tasks.
7. In `STATUS.md`, record the evaluated commit and update two lists, adding a section if it is missing:
   - **Lessons:** add what the retro taught that will matter again, one line each: what to do, and why. Keep at most 5. Merge similar ones, and drop those a test or automated check now covers. The full retro stays in Chapter 5.
   - **Later:** work the user agreed to postpone, each with a date or an event. Remove what is done or dropped.
