---
name: test
description: The testing ground. Build a throwaway prototype on its own branch to answer one question.
argument-hint: "[question to answer]"
disable-model-invocation: true
---

# Test: the testing ground

Question: $ARGUMENTS

1. If there is no question, take the riskiest unknown from `03-methodology.md` and confirm it with the user. One prototype answers one question. Write down what result would mean keep, change, or drop.
2. Check `git status`. If there is uncommitted work, stop and ask what to do with it. Never stash or discard it yourself.
3. Work in a separate git worktree on a branch named `proto/<slug>`, so the real project is untouched.
4. Build the smallest thing that answers the question. Use the `prototype` skill if it is installed. No polish, no real user data, state in memory, one command to run it.
5. Run it. Let the user try it when the question is about look or feel.
6. Ask for the verdict: keep, change, or drop.
7. Record the question, what was observed, the verdict, and the branch name under "Prototypes" in `04-results.md`. If the verdict changes the plan, update Chapter 3 and the tasks too.
8. Commit the prototype on its branch only if the user agrees. Never merge it into the main branch: rebuild the idea properly in a sprint.
