---
name: b
description: Build this clone so the person can try it. Brings main in, pushes, waits its turn, builds into the clone's own folder and remembers which build it was. Use when the user types /b or asks for a build.
argument-hint: "[one more thing to do first]"
---

# /b: build

Input: $ARGUMENTS (anything here is one more thing to do before building)

The build command and the rest are in `.claude/flow.md`. If it isn't there, find them in the repository, ask about what you can't, and save it the way /work describes.

1. **Anything the person sent while you worked** goes in this build, not the next. Do it first.
2. **Bring main in.** Commit what is loose, then `git fetch origin && git merge origin/<main>`, so nobody tests a build that is missing what landed this morning. Settle a clash the way /merge does.
3. **Is there anything to build?** `cat "$(git rev-parse --git-dir)/flow/built"` is the commit of the last build; no such file means this is the first. If only notes, docs or tests changed since that commit (`git diff --stat <it>`), say so and stop.
4. **Push**, so the work is safe and can be built elsewhere.
5. **Is there room?** (`df -h .`) If the disk is nearly full, clear only what can be made again, and only what you can name: old build folders, caches. Never anything a person made.
6. **Build**, one at a time on this machine, first come first served:

   ```bash
   bash "${CLAUDE_SKILL_DIR}/turn.sh" build bash -c '<the build command>'
   ```

   It can wait behind another chat's build, so run it in the background and say how many are ahead.

   **Every clone builds into its own folder.** Point two clones at one build folder and a build can say it succeeded, and hand over another task's app. For Xcode that is `-derivedDataPath .build/xcode` inside the clone (kept out of git). Downloads and compile caches can be shared; that is what makes a new clone quick.
7. **If it fails**, read the first real error.
   - A mistake in the code: fix it and build again.
   - A broken cache or a locked build database: clear the one folder the error names, and build once more. Only once.
   - Anything else: show the error. Don't guess.
8. **Make sure it is the new one**: what came out is in this clone and newer than the moment the build began.
9. **Remember it**: `d="$(git rev-parse --git-dir)/flow"; mkdir -p "$d"; git rev-parse HEAD > "$d/built"`.
10. Move the task to Testing. Then say what was built, from which commit, and how to try it, or run /r.

**No turn.sh beside this file** (someone pasted this in)? Check that no other build is running (`ps`), then build.
