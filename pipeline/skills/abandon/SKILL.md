---
name: abandon
description: Give up on this clone. Keeps one file with everything in it, deletes the clone and its branch, and puts the task back.
argument-hint: "[clone folder] [why]"
disable-model-invocation: true
---

# /abandon: put it down safely

Input: $ARGUMENTS

1. **Say what would go**, before anything goes: the commits that aren't in main (`git log --oneline origin/<main>..HEAD`), files that aren't committed, stashes. If there is work worth keeping, say so in one line and wait for a yes. If there is nothing, just carry on.
2. **Stop anything still running** from this clone.
3. **Delete it**, from the main folder:

   ```bash
   cd "$(git config flow.home)" && bash "${CLAUDE_SKILL_DIR}/sweep.sh" --lose <clone folder>
   ```

   It first saves every branch, stash and loose file in one bundle under the main folder's `.git/flow/abandoned/`. If that copy can't be made, nothing is deleted.
4. **Put the task back** (the `to do:` line of `.claude/flow.md`), with a comment saying why, if they gave a reason. If it sounds as if nobody wants the task at all any more, ask whether to close it instead.
5. **Say how to get it back**: `git fetch <the bundle> refs/heads/<branch>:refs/heads/<branch>`, in the main folder.
