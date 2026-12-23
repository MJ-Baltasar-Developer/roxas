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
3. Check each serious finding against the code before you repeat it. Say which ones you rejected and why.
4. Write the entry in `05-evaluation.md` from the template: goal by goal against Chapter 1's success measures, findings, and a verdict of keep, fix, or drop.
5. Short retro: what slowed us down, which mistake a test or automated check could have caught, what used tokens for little value. Suggest at most three improvements.
6. Ask the user what happens next: fixes, another sprint, or done. Turn agreed fixes into tasks.
7. Record the evaluated commit in `STATUS.md`.
