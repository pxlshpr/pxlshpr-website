---
name: cw
description: Clone the project for one task and start work on it there (clone + /work). Use when the user types /cw, or asks to start a task in its own clone.
argument-hint: "<task, or what you want in your own words>"
---

# /cw: a clone of its own, then /work

Input: $ARGUMENTS

The first word is the task (`42`, `APP-42`). The rest is a note from the person about it.

If it doesn't start with a task's name, the whole line is the task: "make the login button bigger". Give it a short name in lowercase with dashes (`login-button`) and use that wherever this says `<task>`.

**First time in this project?** If its main folder has no `.claude/flow.md`, set that up first, the way the /work skill describes. The clone copies what that file names.

1. **Make the clone**, from anywhere in the project:

   ```bash
   bash "${CLAUDE_SKILL_DIR}/clone.sh" <task>
   ```

   The last line it prints is the clone's folder, beside the project (`app` → `app-42`). It is a whole repository on its own branch, pointed at the real remote, with the ignored files the project needs (`.env`, and whatever the `copy:` line of `.claude/flow.md` names) copied in. If it says "already there" or "carrying on", this task was started before: read its commits and carry on from them.

2. **Go there and stay there.** `cd` into it. Everything from now on happens in the clone. Never edit the main folder or another clone.

3. **Make it ready to run**, if the project needs that: install dependencies (`npm ci`, `uv sync`, `bundle install`…). If it runs a server, give this clone a port of its own.

4. **Do the task**: follow the /work skill with the same input. If /work isn't installed: read the task, say in a few lines what you will change, do it, commit and push as you go, then tell the person how to try it.

**No clone.sh beside this file** (someone pasted this in)? Do the same by hand: `git clone --local <project> <project>-<task>`; in it, `git remote set-url origin <the project's own remote URL>`, `git fetch origin`, `git switch --no-track -c <task> origin/<main>`; copy the ignored `.env` files over; then `git config flow.home <the project's folder>`, `git config flow.main <main>` and `git config flow.task <task>`, which the other skills read.
