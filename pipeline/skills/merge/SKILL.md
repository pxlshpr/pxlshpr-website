---
name: merge
description: Land this clone's branch in main with judgement on top of git, then close the task and delete the clone. Use when the user types /merge or says the work is good to go in. Never start it unasked.
argument-hint: "[clone folder]"
---

# /merge: land it, then tidy up

Input: $ARGUMENTS (another clone's folder, or nothing for this one)

1. **Which clone.** `git rev-parse --show-toplevel`, its task (`git config flow.task`) and the project's main folder (`git config flow.home`). If flow.home is empty, this folder wasn't made by /cw. Find the folder it was cloned from, ask if you aren't sure, then set `flow.home`, `flow.main` and `flow.task`.
2. **Commit what is loose.** Look at it first (`git status`, `git diff`). No secrets, no build output, nothing that belongs to another task.
3. **Bring main in**, here in the clone, where a mess can't hurt anyone: `git fetch origin && git merge origin/<main>`. If they clash, settle it by the rules below. Read what merged by itself too: two changes can fit line by line and still break each other.
4. **Check the two together**: the `check:` line of `.claude/flow.md`. If it fails, fix it if the cause is plain; otherwise stop and say what failed. Commit and push. What lands next is exactly what you checked here.
5. **Land it.**

   ```bash
   bash "${CLAUDE_SKILL_DIR}/land.sh" <clone folder> "Merge 42: search by photo"
   ```

   It takes its turn if another chat is merging, brings the main folder up to date, merges there, pushes, and makes sure the remote has it. It won't land a clone that is missing something main has.

   | It ends with | Do this |
   |---|---|
   | 0, landed | Go on. |
   | 10, main has moved on | Someone landed while you were checking. Main is untouched. Do steps 3 and 4 again, then this. |
   | 11, the main folder isn't ready | Someone has unsaved work there, or commits nobody pushed, or it is on another branch. Say what is there and ask. Never commit, push, stash or discard it yourself. |
   | 12, nothing to land | Say so. Go on only if the person wants the clone gone. |
   | 13, the remote | It couldn't be reached, or it refused. Say why. The main folder is back as it was and the clone still has everything. |
   | 2, the clone isn't ready | It says why. Put that right and run it again. |

   **If main only takes pull requests:** do steps 3 and 4 just the same, push the branch and open one (`gh pr create`). Do the rest after it has been merged and the main folder pulled.
6. **Bring back new ignored files**, if this task made any the project needs (artwork, a new setting in `.env`). Copy them to the main folder only where nothing is in the way, and never on top of a file git tracks. For `.env`, name the new setting; don't print its value.
7. **Close the task** (the `done:` line). A clone that isn't for one task, like a pipeline's ledger, has nothing to close.
8. **Tidy up.** Stop anything still running from the clone. Then, from the main folder, because you can't delete the folder you are standing in:

   ```bash
   cd "$(git config flow.home)" && bash "${CLAUDE_SKILL_DIR}/sweep.sh" <clone folder>
   ```

   It deletes the clone, its branch on the remote and its Xcode build files, and refuses if anything in there isn't in main yet. If it refuses, read out what it says and ask. Never delete the folder another way.
9. **Say it in three lines**: what landed, any clash and how you settled it, and that this chat can be closed.

## Settling a clash

For every place that clashes, find out what the other side was for: `git log origin/<main> -- <file>`, its message, its task. Then:

- **Both added something:** keep both, in the order that reads best.
- **Both raised a number** (a version, a build): keep the higher. For numbered migrations, give yours the next free number.
- **One moved what the other changed:** make the change in its new place.
- **A lock file or anything generated:** take main's, then run the tool that makes it.
- **They want opposite things:** stop. Put each side in one line, say which you would keep and why, and ask.

Never drop a side you don't understand, and never take one side for a whole file you haven't read.

**No scripts beside this file** (someone pasted this in)? The same by hand, in the main folder, which must be clean and on main: `git pull --ff-only`, `git fetch <clone> refs/heads/<branch>`, `git merge --no-ff FETCH_HEAD`, `git push`. On a clash, `git merge --abort` and go back to step 3. Before deleting the clone, check that `git status` and `git stash list` are empty there and that `git merge-base --is-ancestor <its last commit> origin/<main>` succeeds.
