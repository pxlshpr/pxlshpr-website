# The skills behind pxlshpr.app/pipeline

Eight Claude Code skills that work together, and each works alone.

| Type | It does |
|---|---|
| `/cw 42` | Makes a clone of the project for task 42 and does the task in it. `/cw make the button bigger` works too |
| `/work 42` | Reads the task, shares a plan, does it in small pushed commits |
| `/b` `/r` `/br` | Builds · runs the last build again · both |
| `/merge` | Lands the clone in main, settles clashes, closes the task, deletes the clone |
| `/abandon` | Gives up on a clone, but keeps a copy |
| `/pipeline` | Runs every open clone from one chat, one build ahead of you |

**Install:** unpack into `~/.claude/skills/`, so that `~/.claude/skills/cw/SKILL.md` exists. Claude Code picks them up by itself (if it doesn't, type `/reload-skills`). Then, inside your project, type `/cw` and a task's number, or what you want in plain words. The first one asks how your project is built and where its tasks are kept, and writes that in `.claude/flow.md`.

**You need** Claude Code, git and bash. GitHub Issues needs `gh`. Made on macOS; every script is also tested on Linux. On Windows, use WSL.

**What they touch:** folders beside your project named `<project>-<task>`, branches with the task's name on your remote, `.claude/flow.md` in your project, `flow.*` in each clone's git config, and `~/.claude/turns/` for the queue. `/merge` pushes to main: if yours only takes pull requests, say so once and it opens one instead.
