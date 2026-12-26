---
name: work
description: Do one task from the project's task manager. Reads it, moves it to Doing, shares a plan, works in small pushed commits, and hands it over to try. Use when the user types /work, or says "let's do 42".
argument-hint: "<task, or what you want in your own words>"
---

# /work: do one task

Input: $ARGUMENTS

The first word is the task. The rest is a note from the person, and it wins where it differs from the task. With no input, use `git config flow.task`, or ask. If it doesn't start with a task's name, the whole line is the task, and steps that read or move one in a task manager don't apply.

How to read, move and close a task is in the project's `.claude/flow.md`. If that file isn't there, set it up once (last section), then carry on.

1. **Read all of it**: title, description, every comment, every attachment. Open the pictures; they often hold the real request. If it names other tasks, read those too.
2. **Move it to Doing.**
3. **Look before deciding.** Read the code it touches, the project's CLAUDE.md or README, and what `git log` says about those files. Check it hasn't been done already.
4. **Say the plan, then carry on.** A few lines: what will change, where it will show, what you decided and why, any question. Don't wait for an answer, unless the task says to or the change can't be undone.
5. **Do the work.** Small commits that each make sense alone, named `<task>: what changed`. Push each one (`git push -u origin HEAD`), so it can be read from any device and outlives this folder. Keep to the task. Anything else you notice goes in your last message, not in the diff.
6. **Check it.** Run the project's `check`. Then use the thing itself, the way the person would.
7. **Hand it over.** What changed, in plain words. Then the steps to try it, one per line, each with what they should see. Say what you couldn't check. Move the task to Testing. If trying it needs a build, finish with /br instead, which does all of this (or /b, when it can't be opened from here).

/merge closes the task, not this.

## Setting up `.claude/flow.md` (once per project)

Work out what you can from the repository (README, package.json, Makefile, the Xcode project, CI). Ask for the rest in one message, and ask whether you may commit this one file straight to main. Then write it in the main folder (`git config flow.home`, or this folder if that is empty), commit it alone and push. If you are already in a clone, merge main into it and copy in the files that `copy:` names.

```markdown
# How we work on this project
Read by /cw, /work, /b, /r, /br, /merge, /abandon and /pipeline. Edit it freely.

main: main
check: npm test
build: npm run build
run: npm run preview, then open http://localhost:4173
release: none
copy: .env .env.local

## Tasks
kept in: GitHub Issues
read: gh issue view N --json number,title,body,labels,comments,url
doing: gh issue edit N --add-label doing
testing: gh issue edit N --remove-label doing --add-label testing
done: gh issue close N --reason completed
to do: gh issue edit N --remove-label doing --remove-label testing
comment: gh issue comment N --body "…"
```

- `main` is the branch everything starts from and lands in.
- `check` is the quickest command that proves the project still works. `build` makes something the person can try. `run` is how they try it.
- `copy` names the files git ignores that a new clone needs. Never write what is in them.
- The Tasks part for GitHub Issues, Linear, Jira, Notion and a plain text file is in `${CLAUDE_SKILL_DIR}/task-managers.md`. Anything else works too, if you can read, move and close a task there from a command or a connected tool. So does nothing at all: write `kept in: nowhere`.
