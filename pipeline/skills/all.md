# Eight skills for working on many tasks at once

Below is every file of eight small skills. They were made for Claude Code, and any coding agent that can run a shell can use them.

1. Save each file under the path in its heading, inside `~/.claude/skills/`. If I use another agent, use the folder it reads skills from, or make one called `skills` and tell me where it is. If a file is already there, leave it alone and tell me.
2. In these files, `${CLAUDE_SKILL_DIR}` is the folder the file is in, and `$ARGUMENTS` is what I typed after the command.
3. When I type `/cw`, `/work`, `/b`, `/r`, `/br`, `/merge`, `/abandon` or `/pipeline`, follow that folder's `SKILL.md`.

Then tell me how to start my first task.

## File: cw/SKILL.md

````markdown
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
````

## File: cw/clone.sh

````bash
#!/bin/bash
# clone.sh <task>    Make a clone of this project for one task, on a branch named after it.
# Run it anywhere inside the project, or inside another of its clones. The last line it
# prints is the clone's folder. If that clone is already there, it only says so.
set -euo pipefail
task=${1:?usage: clone.sh <task>}
case $task in *[!A-Za-z0-9._-]*|-*|.*) echo "a task's name can only have letters, numbers, dots, dashes and underscores" >&2; exit 2;; esac

home=$(git rev-parse --show-toplevel)
from=$(git -C "$home" config --get flow.home || true)
if [ -n "$from" ] && [ -d "$from" ]; then home=$from; fi     # started inside a clone: use the main folder
name=$(basename "$home"); dir="$(dirname "$home")/$name-$task"
url=$(git -C "$home" remote get-url origin 2>/dev/null || true)
main=$(sed -n 's/^main:[[:space:]]*\([^[:space:]]*\).*/\1/p' "$home/.claude/flow.md" 2>/dev/null | head -1 || true)
[ -n "$main" ] || main=$(git -C "$home" symbolic-ref --quiet --short refs/remotes/origin/HEAD 2>/dev/null | sed 's|^origin/||' || true)
[ -n "$main" ] || main=$(git -C "$home" branch --show-current)

if [ -d "$dir/.git" ]; then
  echo "already there, on branch $(git -C "$dir" branch --show-current)"; echo "$dir"; exit 0
fi
[ ! -e "$dir" ] || { echo "$dir is in the way, and it isn't a clone" >&2; exit 1; }

# A local clone hard-links the history, so it takes seconds and little room. If that can't
# be done (another disk, or something was writing to the project), copy it the plain way.
git clone --quiet --local "$home" "$dir" 2>/dev/null || git clone --quiet --no-hardlinks "$home" "$dir"
cd "$dir"
start="origin/$main"
if [ -n "$url" ]; then            # point it at the real remote, not at the folder it was copied from
  git remote set-url origin "$url"
  git fetch --quiet --prune origin
fi
git rev-parse --verify --quiet "$start" >/dev/null || { [ -z "$url" ] || echo "the remote has no $main, so this starts from what the main folder has"; start=HEAD; }
if git show-ref --verify --quiet "refs/remotes/origin/$task"; then
  git switch --quiet -C "$task" --track "origin/$task"; echo "carrying on from $task, which was already pushed"
else
  git switch --quiet --no-track -c "$task" "$start"
fi
git config flow.home "$home"; git config flow.main "$main"; git config flow.task "$task"

# Settings kept in the main folder's own git config don't come along by themselves.
for k in user.name user.email user.signingkey commit.gpgsign core.hooksPath; do
  v=$(git -C "$home" config --local --get "$k" || true); [ -z "$v" ] || git config "$k" "$v"
done
# Neither do ignored files. Copy the ones named on the `copy:` line of .claude/flow.md.
want=$(sed -n 's/^copy:[[:space:]]*//p' "$home/.claude/flow.md" 2>/dev/null | head -1 || true)
[ -n "$want" ] || want=".env .env.*"
set -f; for p in $want; do
  git -C "$home" ls-files --others --ignored --exclude-standard -z -- ":(glob)**/$p" ":(glob)$p" ":(glob)$p/**" |
  while IFS= read -r -d '' f; do
    case $f in node_modules/*|*/node_modules/*) continue;; esac
    [ -e "$dir/$f" ] && continue
    mkdir -p "$dir/$(dirname "$f")"; cp -p "$home/$f" "$dir/$f"; echo "copied $f"
  done
done; set +f
# The notes the skills read, when the project keeps them out of git.
if [ -f "$home/.claude/flow.md" ] && [ ! -e .claude/flow.md ] && git -C "$home" check-ignore -q .claude/flow.md; then mkdir -p .claude; cp -p "$home/.claude/flow.md" .claude/flow.md; fi
[ ! -f .gitmodules ] || git submodule --quiet update --init --recursive
echo "made from $main, on branch $task"
echo "$dir"
````

## File: work/SKILL.md

````markdown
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
````

## File: work/task-managers.md

````markdown
# The Tasks part of `.claude/flow.md`

/work reads a task and moves it to Doing, the build moves it to Testing, /merge closes it. Those are the only things a task manager has to do. Copy the one the person uses, and try `read` on a real task before you save it.

## GitHub Issues (the default)

Needs the `gh` command, signed in (`gh auth status`). Make the two labels once, if `gh label list` doesn't show them: `gh label create doing --color FBBF24` and `gh label create testing --color C084FC`.

```markdown
kept in: GitHub Issues
read: gh issue view N --json number,title,body,labels,comments,url
doing: gh issue edit N --add-label doing
testing: gh issue edit N --remove-label doing --add-label testing
done: gh issue close N --reason completed
to do: gh issue edit N --remove-label doing --remove-label testing
comment: gh issue comment N --body "…"
```

Read with `--json`: when the output isn't a terminal, `--comments` prints only the comments. Pictures are links in the text; download them and look.

## Linear

Once, in a terminal: `claude mcp add --transport http --scope user linear-server https://mcp.linear.app/mcp`, then type `/mcp` in Claude Code to sign in.

```markdown
kept in: Linear, team APP
read: the linear-server tools: get issue APP-N, with its comments and attachments
doing: set its state to In Progress
testing: set its state to In Review
done: set its state to Done
to do: set its state to Todo
```

Write down the state names the team really uses.

## Jira

Once: `claude mcp add --transport http --scope user atlassian https://mcp.atlassian.com/v2/mcp`, then `/mcp` to sign in.

```markdown
kept in: Jira, project APP
read: the atlassian tools: getJiraIssue APP-N (getAccessibleAtlassianResources gives the cloudId it needs)
doing: transitionJiraIssue to In Progress (listJiraIssueTransitions gives the ids)
testing: transitionJiraIssue to In Review
done: transitionJiraIssue to Done
to do: transitionJiraIssue to To Do
```

## Notion

Once: `claude mcp add --transport http --scope user notion https://mcp.notion.com/mcp`, then `/mcp` to sign in.

```markdown
kept in: Notion, the database "Tasks" (its URL)
read: the notion tools: find the page whose ID or number is N, and read all of it
doing: set Status to Doing
testing: set Status to Testing
done: set Status to Done
to do: set Status to To do
```

## Nothing at all

```markdown
kept in: nowhere. The line the person types is the task
```

Put that line at the top of your first commit's message, so /merge and /pipeline can still see what the clone is for.

## A text file

`tasks.md` in the main folder. Every clone carries an old copy of it, from the day it was made. Never read or change that one, or two chats will see two different lists.

```markdown
kept in: tasks.md in the main folder (git config flow.home), never a clone's own copy
read: the line with N after its box, and the indented lines under it
doing: bash ~/.claude/skills/work/tick.sh N doing
testing: bash ~/.claude/skills/work/tick.sh N testing
done: bash ~/.claude/skills/work/tick.sh N done
to do: bash ~/.claude/skills/work/tick.sh N to-do "why, if there is a reason"
```

(If the skills are inside the project, it is `.claude/skills/work/tick.sh`.) `tick.sh` changes that one line in the main folder's copy, commits only that file and pushes it. The list looks like this (`[ ]` to do, `[/]` doing, `[?]` testing, `[x]` done):

```markdown
- [ ] 42 Search by photo
      Let people find an item with a picture of it.
- [/] 43 Dark mode
- [x] 41 Faster first open
```
````

## File: work/tick.sh

````bash
#!/bin/bash
# tick.sh <task> doing|testing|done|to-do ["a comment"]    Move a task in the project's tasks.md.
# Every clone carries its own old copy of that file. This always changes the one in the main
# folder, commits only that file, and pushes it if it can. It waits while a merge runs there.
#   0 moved   2 asked for wrongly   3 no such task   11 the main folder isn't on its main branch
set -uo pipefail
here=$(cd "$(dirname "$0")" && pwd)
if [ "${1:-}" != --held ]; then
  home=$(git config --get flow.home || git rev-parse --show-toplevel) || exit 2
  set -- --held "$home" "$@"; turn="$here/../merge/turn.sh"
  if [ -f "$turn" ]; then exec bash "$turn" "merge-$(basename "$home")" bash "$here/tick.sh" "$@"; fi
fi
home=$2 task=${3:-} state=${4:-} note=${5:-}
case $state in doing) box=/;; testing) box='?';; done) box=x;; to-do) box=' ';; *) echo 'usage: tick.sh <task> doing|testing|done|to-do ["a comment"]' >&2; exit 2;; esac
file="$home/tasks.md"; [ -f "$file" ] || { echo "there is no tasks.md in $home" >&2; exit 2; }
main=$(git config --get flow.main || git -C "$home" symbolic-ref --quiet --short refs/remotes/origin/HEAD 2>/dev/null | sed 's|^origin/||'); on=$(git -C "$home" branch --show-current)
[ -z "$main" ] || [ "$on" = "$main" ] || { echo "the main folder is on '$on', not '$main'"; exit 11; }

new=$(mktemp); trap 'rm -f "${new:?}"' EXIT
TASK=$task BOX=$box NOTE=$note awk '
  function say() { if (mine && ENVIRON["NOTE"] != "") print "      " ENVIRON["NOTE"]; mine = 0 }
  {
    if (match($0, /^[ \t]*[-*] \[.\] /)) {
      say(); n = RLENGTH; split(substr($0, n + 1), word, /[ \t:]/); sub(/^#/, "", word[1])
      if (!found && word[1] == ENVIRON["TASK"]) { found = mine = 1; $0 = substr($0, 1, n - 3) ENVIRON["BOX"] substr($0, n - 1) }
    } else if ($0 !~ /^[ \t]+[^ \t]/) say()
    print
  }
  END { say(); exit !found }' "$file" > "$new" || { echo "there is no task $task in $file"; exit 3; }
if cmp -s "$new" "$file"; then echo "$task is already $state"; exit 0; fi
cat "$new" > "$file"
if ! git -C "$home" ls-files --error-unmatch tasks.md >/dev/null 2>&1; then echo "$task: $state (tasks.md isn't in git, so it is only on this machine)"; exit 0; fi
git -C "$home" commit --quiet -m "Task $task: $state${note:+ ($note)}" -- tasks.md || exit 1
if git -C "$home" remote get-url origin >/dev/null 2>&1; then
  own=$(git -C "$home" rev-list --count "refs/remotes/origin/$on..HEAD" -- . ':(exclude)tasks.md' 2>/dev/null || echo 1)
  if [ "$own" = 0 ] && git -C "$home" push --quiet origin "$on" 2>/dev/null; then echo "$task: $state, pushed"; exit 0; fi
  echo "$task: $state, not pushed yet (the next merge takes it along)"; exit 0
fi
echo "$task: $state"
````

## File: b/SKILL.md

````markdown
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
````

## File: b/turn.sh

````bash
#!/bin/bash
# turn.sh <queue> <command…>    Run a command when it is your turn.
# One at a time per queue, first come first served, across every chat on this machine.
# A turn held by a process that has died is passed on, so nothing waits for ever.
set -u
q="$HOME/.claude/turns/${1:?usage: turn.sh <queue> <command…>}"; shift
mkdir -p "$q"; me="$(date +%s)-$$"; echo $$ > "$q/$me"; held="$q/.held"; said=""
free() { rm -f "${held:?}/pid"; rmdir "${held:?}" 2>/dev/null; }
leave() { [ "$(cat "$held/pid" 2>/dev/null)" = $$ ] && free; rm -f "${q:?}/${me:?}"; }
trap leave EXIT; trap 'exit 130' INT TERM HUP
alive() { [ -n "$1" ] && kill -0 "$1" 2>/dev/null; }
while :; do
  first=$(ls "$q" | sort -n | head -1)
  if [ "$first" = "$me" ]; then
    if mkdir "$held" 2>/dev/null; then echo $$ > "$held/pid"; break; fi
    who=$(cat "$held/pid" 2>/dev/null)
    if [ -n "$who" ]; then alive "$who" || { free; continue; }
    elif [ -n "$(find "$held" -maxdepth 0 -mmin +1 2>/dev/null)" ]; then free; continue; fi
  elif [ -n "$first" ]; then
    alive "$(cat "$q/$first" 2>/dev/null)" || { rm -f "${q:?}/${first:?}"; continue; }
  else echo $$ > "$q/$me"; continue; fi
  n=$(ls "$q" | sort -n | grep -n "^$me\$" | cut -d: -f1); n=${n:-1}
  [ "$n" = "$said" ] || { echo "waiting my turn: $([ "$n" -le 1 ] && echo next || echo "$((n - 1)) ahead")"; said=$n; }
  sleep "${TURN_POLL:-3}"
done
"$@"
````

## File: r/SKILL.md

````markdown
---
name: r
description: Run the last build again without building. Puts it on the device, or opens it. Use when the user types /r or asks to open or install the build they already have.
---

# /r: run the last build

Input: $ARGUMENTS

1. The last build's commit is in `"$(git rev-parse --git-dir)/flow/built"`. No such file means nothing has been built here: say so, and offer /br.
2. **Is it still what they want?** Count what came after it: `git log --oneline <that commit>..HEAD`, plus anything not committed. If there is something, run the old build anyway, and say it in one line: "This is the build from before the last 3 changes. /br makes a new one."
3. **Run it** with the `run:` line of `.claude/flow.md`: open the page, start the app, install it on the phone. If a server from an earlier run of this clone is still up, stop that one first. Leave other clones' servers alone.
4. **If the device can't be reached**, say which one and why, and give the next best way: a preview link, another device, or "tell me when it's back".
5. **Check that it opened.** Then give the steps to try, one per line, each with what they should see.
````

## File: br/SKILL.md

````markdown
---
name: br
description: Build this clone, then put the new build in the person's hands (/b then /r). Use when the user types /br, or says "build it and let me try".
argument-hint: "[one more thing to do first]"
---

# /br: build, then run

Input: $ARGUMENTS

1. Follow the /b skill with the same input. If it stops (nothing to build, a compile error, a clash that needs an answer), stop here too and say why.
2. Follow the /r skill.
3. One message at the end: what is in this build, in plain words; how to open it; the steps to try, one per line, each with what they should see.

If those two aren't installed: commit what is loose, bring main in, build with the project's own command into a folder that belongs to this clone, open or install the result, and check that it really is the new one.
````

## File: merge/SKILL.md

````markdown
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
````

## File: merge/land.sh

````bash
#!/bin/bash
# land.sh <clone folder> "<message>"    Put a finished clone's branch into main, and push it.
# It merges in the project's main folder, never leaves that folder half merged, and takes
# its turn when another chat is merging the same project.
#   0 landed   10 main has moved on since the clone last took it in (main is untouched)
#   11 the main folder isn't ready
#   12 nothing to land   13 couldn't push   2 the clone isn't ready
set -uo pipefail
here=$(cd "$(dirname "$0")" && pwd)
if [ "${1:-}" != --held ]; then
  clone=$(cd "${1:?usage: land.sh <clone folder> \"<message>\"}" && git rev-parse --show-toplevel) || exit 2
  home=$(git -C "$clone" config --get flow.home) || { echo "$clone doesn't say which folder it was cloned from: git -C '$clone' config flow.home <folder>" >&2; exit 2; }
  exec bash "$here/turn.sh" "merge-$(basename "$home")" bash "$here/land.sh" --held "$clone" "$home" "${2:?say what this merge does}"
fi
clone=$2 home=$3 msg=$4
main=$(git -C "$clone" config --get flow.main || echo main); branch=$(git -C "$clone" branch --show-current)
[ -n "$branch" ] || { echo "the clone isn't on a branch" >&2; exit 2; }
[ -z "$(git -C "$clone" status --porcelain)" ] || { echo "the clone has work that isn't committed:"; git -C "$clone" status --short; exit 2; }
[ "$(git -C "$home" branch --show-current)" = "$main" ] || { echo "the main folder is on '$(git -C "$home" branch --show-current)', not '$main'"; exit 11; }
if [ -n "$(git -C "$home" status --porcelain --untracked-files=no)" ]; then
  echo "the main folder has changes of its own that aren't committed:"; git -C "$home" status --short --untracked-files=no; exit 11
fi
remote=$(git -C "$home" remote get-url origin 2>/dev/null || true)
for try in 1 2 3; do
  if [ -n "$remote" ]; then
    git -C "$home" fetch --quiet origin "$main" || { echo "couldn't reach the remote"; exit 13; }
    # landing pushes main, so commits someone made there and never pushed would go out with it
    own=$(git -C "$home" log --format='  %h %s' "refs/remotes/origin/$main..HEAD" -- . ':(exclude)tasks.md')
    if [ -n "$own" ]; then echo "the main folder has commits that were never pushed:"; echo "$own"; exit 11; fi
    # a merge, not only a fast forward: the main folder may have commits of its own (a task ticked off)
    if ! out=$(git -C "$home" merge --no-edit -m "Bring $main up to date" "refs/remotes/origin/$main" 2>&1); then
      git -C "$home" merge --abort 2>/dev/null; echo "the main folder can't be brought up to date:"; echo "$out"; exit 11
    fi
  fi
  # by its full name: a branch called 2385 can be mistaken for the start of a commit's name
  git -C "$home" fetch --quiet --no-tags "$clone" "refs/heads/$branch" || exit 2
  tip=$(git -C "$home" rev-parse FETCH_HEAD); before=$(git -C "$home" rev-parse HEAD)
  if git -C "$home" merge-base --is-ancestor "$tip" HEAD; then echo "nothing to land: $branch is already in $main"; exit 12; fi
  # what lands must be what was checked, so the clone has to have everything main has (a ticked-off task aside)
  unseen=$(git -C "$home" diff --name-only "$tip...HEAD" -- . ':(exclude)tasks.md')
  if [ -n "$unseen" ]; then echo "$main has changes this clone hasn't been checked with. Bring $main in, check, and run this again:"; echo "$unseen" | head -12; exit 10; fi
  if ! out=$(git -C "$home" merge --no-ff -m "$msg" "$tip" 2>&1); then
    files=$(git -C "$home" diff --name-only --diff-filter=U); git -C "$home" merge --abort 2>/dev/null || git -C "$home" reset --quiet --keep "$before"
    if [ -n "$files" ]; then echo "clash in:"; echo "$files"; exit 10; fi
    echo "$out"; exit 11
  fi
  [ -n "$remote" ] || { echo "landed $branch in $main ($(git -C "$home" rev-parse --short HEAD)); there is no remote to push to"; exit 0; }
  if git -C "$home" push --quiet origin "$main"; then
    git -C "$home" fetch --quiet origin "$main"
    git -C "$home" merge-base --is-ancestor "$tip" "refs/remotes/origin/$main" || { echo "pushed, but origin/$main doesn't have it"; exit 13; }
    echo "landed $branch in $main ($(git -C "$home" rev-parse --short HEAD)), pushed"; exit 0
  fi
  git -C "$home" reset --quiet --keep "$before"; echo "$main moved on while merging, trying again"
done
echo "couldn't push $main"; exit 13
````

## File: merge/sweep.sh

````bash
#!/bin/bash
# sweep.sh [--lose] <clone folder>    Delete a clone, its branch on the remote and its build files.
# It refuses (20) while anything in the clone isn't in main yet, and says what.
# --lose, for /abandon: keep everything in one bundle file first, then delete it anyway.
set -uo pipefail
lose=""; if [ "${1:-}" = --lose ]; then lose=1; shift; fi
clone=$(cd "${1:?usage: sweep.sh [--lose] <clone folder>}" && git rev-parse --show-toplevel) || exit 2
home=$(git -C "$clone" config --get flow.home) || { echo "$clone isn't one of ours: it has no flow.home" >&2; exit 2; }
main=$(git -C "$clone" config --get flow.main || echo main); branch=$(git -C "$clone" branch --show-current); name=$(basename "$clone")
case $name in "$(basename "$home")"-?*) ;; *) echo "$clone isn't named after $(basename "$home"), so I won't delete it" >&2; exit 2;; esac
[ "$clone" != "$home" ] && [ "$(dirname "$clone")" = "$(dirname "$home")" ] || { echo "$clone isn't beside $home, so I won't delete it" >&2; exit 2; }

left=$( [ -z "$(git -C "$clone" status --porcelain)" ] || echo "files that aren't committed"
  [ -z "$(git -C "$clone" stash list)" ] || echo "a stash"
  git -C "$clone" for-each-ref --format='%(refname)' refs/heads | while IFS= read -r ref; do
    git -C "$home" fetch --quiet --no-tags "$clone" "$ref" && git -C "$home" merge-base --is-ancestor FETCH_HEAD "refs/heads/$main" || echo "commits on ${ref#refs/heads/} that aren't in $main"
  done )
if [ -n "$left" ] && [ -z "$lose" ]; then echo "not deleting $name. It still has:"; echo "$left"; exit 20; fi
if [ -n "$left" ]; then
  mkdir -p "$home/.git/flow/abandoned"; keep="$home/.git/flow/abandoned/$name-$(date +%Y%m%d-%H%M%S).bundle"
  if [ -n "$(git -C "$clone" status --porcelain)" ]; then git -C "$clone" add -A && git -C "$clone" commit --quiet --no-verify -m "Unfinished work, kept when $name was abandoned" || exit 1; fi
  git -C "$clone" bundle create --quiet "$keep" --branches $(git -C "$clone" rev-parse --verify --quiet refs/stash >/dev/null && echo refs/stash) || { echo "couldn't keep a copy, so nothing was deleted"; exit 1; }
  echo "kept a copy: $keep"
fi

if git -C "$clone" remote get-url origin >/dev/null 2>&1 && [ -n "$branch" ] && [ "$branch" != "$main" ]; then
  if git -C "$clone" ls-remote --exit-code --heads origin "refs/heads/$branch" >/dev/null 2>&1; then
    git -C "$clone" push --quiet origin --delete "refs/heads/$branch" 2>/dev/null
    if git -C "$clone" ls-remote --exit-code --heads origin "refs/heads/$branch" >/dev/null 2>&1; then echo "the branch $branch is still on the remote: delete it there"; else echo "deleted the branch $branch on the remote"; fi
  fi
fi
# Xcode keeps build files outside the project, one folder for each place a project was opened.
for p in "$HOME/Library/Developer/Xcode/DerivedData"/*/info.plist; do
  [ -f "$p" ] || continue
  case $(/usr/libexec/PlistBuddy -c 'Print WorkspacePath' "$p" 2>/dev/null) in
    "$clone"/*) built=$(dirname "$p"); rm -rf "${built:?}"; echo "deleted Xcode's build files for it";;
  esac
done
cd "$home" && rm -rf "${clone:?}" && { git -C "$home" fetch --quiet --prune origin 2>/dev/null; echo "deleted $name"; }
````

## File: merge/turn.sh

````bash
#!/bin/bash
# turn.sh <queue> <command…>    Run a command when it is your turn.
# One at a time per queue, first come first served, across every chat on this machine.
# A turn held by a process that has died is passed on, so nothing waits for ever.
set -u
q="$HOME/.claude/turns/${1:?usage: turn.sh <queue> <command…>}"; shift
mkdir -p "$q"; me="$(date +%s)-$$"; echo $$ > "$q/$me"; held="$q/.held"; said=""
free() { rm -f "${held:?}/pid"; rmdir "${held:?}" 2>/dev/null; }
leave() { [ "$(cat "$held/pid" 2>/dev/null)" = $$ ] && free; rm -f "${q:?}/${me:?}"; }
trap leave EXIT; trap 'exit 130' INT TERM HUP
alive() { [ -n "$1" ] && kill -0 "$1" 2>/dev/null; }
while :; do
  first=$(ls "$q" | sort -n | head -1)
  if [ "$first" = "$me" ]; then
    if mkdir "$held" 2>/dev/null; then echo $$ > "$held/pid"; break; fi
    who=$(cat "$held/pid" 2>/dev/null)
    if [ -n "$who" ]; then alive "$who" || { free; continue; }
    elif [ -n "$(find "$held" -maxdepth 0 -mmin +1 2>/dev/null)" ]; then free; continue; fi
  elif [ -n "$first" ]; then
    alive "$(cat "$q/$first" 2>/dev/null)" || { rm -f "${q:?}/${first:?}"; continue; }
  else echo $$ > "$q/$me"; continue; fi
  n=$(ls "$q" | sort -n | grep -n "^$me\$" | cut -d: -f1); n=${n:-1}
  [ "$n" = "$said" ] || { echo "waiting my turn: $([ "$n" -le 1 ] && echo next || echo "$((n - 1)) ahead")"; said=$n; }
  sleep "${TURN_POLL:-3}"
done
"$@"
````

## File: abandon/SKILL.md

````markdown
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
````

## File: abandon/sweep.sh

````bash
#!/bin/bash
# sweep.sh [--lose] <clone folder>    Delete a clone, its branch on the remote and its build files.
# It refuses (20) while anything in the clone isn't in main yet, and says what.
# --lose, for /abandon: keep everything in one bundle file first, then delete it anyway.
set -uo pipefail
lose=""; if [ "${1:-}" = --lose ]; then lose=1; shift; fi
clone=$(cd "${1:?usage: sweep.sh [--lose] <clone folder>}" && git rev-parse --show-toplevel) || exit 2
home=$(git -C "$clone" config --get flow.home) || { echo "$clone isn't one of ours: it has no flow.home" >&2; exit 2; }
main=$(git -C "$clone" config --get flow.main || echo main); branch=$(git -C "$clone" branch --show-current); name=$(basename "$clone")
case $name in "$(basename "$home")"-?*) ;; *) echo "$clone isn't named after $(basename "$home"), so I won't delete it" >&2; exit 2;; esac
[ "$clone" != "$home" ] && [ "$(dirname "$clone")" = "$(dirname "$home")" ] || { echo "$clone isn't beside $home, so I won't delete it" >&2; exit 2; }

left=$( [ -z "$(git -C "$clone" status --porcelain)" ] || echo "files that aren't committed"
  [ -z "$(git -C "$clone" stash list)" ] || echo "a stash"
  git -C "$clone" for-each-ref --format='%(refname)' refs/heads | while IFS= read -r ref; do
    git -C "$home" fetch --quiet --no-tags "$clone" "$ref" && git -C "$home" merge-base --is-ancestor FETCH_HEAD "refs/heads/$main" || echo "commits on ${ref#refs/heads/} that aren't in $main"
  done )
if [ -n "$left" ] && [ -z "$lose" ]; then echo "not deleting $name. It still has:"; echo "$left"; exit 20; fi
if [ -n "$left" ]; then
  mkdir -p "$home/.git/flow/abandoned"; keep="$home/.git/flow/abandoned/$name-$(date +%Y%m%d-%H%M%S).bundle"
  if [ -n "$(git -C "$clone" status --porcelain)" ]; then git -C "$clone" add -A && git -C "$clone" commit --quiet --no-verify -m "Unfinished work, kept when $name was abandoned" || exit 1; fi
  git -C "$clone" bundle create --quiet "$keep" --branches $(git -C "$clone" rev-parse --verify --quiet refs/stash >/dev/null && echo refs/stash) || { echo "couldn't keep a copy, so nothing was deleted"; exit 1; }
  echo "kept a copy: $keep"
fi

if git -C "$clone" remote get-url origin >/dev/null 2>&1 && [ -n "$branch" ] && [ "$branch" != "$main" ]; then
  if git -C "$clone" ls-remote --exit-code --heads origin "refs/heads/$branch" >/dev/null 2>&1; then
    git -C "$clone" push --quiet origin --delete "refs/heads/$branch" 2>/dev/null
    if git -C "$clone" ls-remote --exit-code --heads origin "refs/heads/$branch" >/dev/null 2>&1; then echo "the branch $branch is still on the remote: delete it there"; else echo "deleted the branch $branch on the remote"; fi
  fi
fi
# Xcode keeps build files outside the project, one folder for each place a project was opened.
for p in "$HOME/Library/Developer/Xcode/DerivedData"/*/info.plist; do
  [ -f "$p" ] || continue
  case $(/usr/libexec/PlistBuddy -c 'Print WorkspacePath' "$p" 2>/dev/null) in
    "$clone"/*) built=$(dirname "$p"); rm -rf "${built:?}"; echo "deleted Xcode's build files for it";;
  esac
done
cd "$home" && rm -rf "${clone:?}" && { git -C "$home" fetch --quiet --prune origin 2>/dev/null; echo "deleted $name"; }
````

## File: pipeline/SKILL.md

````markdown
---
name: pipeline
description: Run every open task clone of a project from one chat. Audits them, plans an order, hands the person one build at a time while the next is made, merges each pass at once, fixes what they find on a ledger in the background, then one last build, release and tidy-up. Use when the user types /pipeline, or says "let's test and ship what's open".
argument-hint: "[tasks…] [resume]"
---

# /pipeline: run the line

Input: $ARGUMENTS

| Input | What it covers |
|---|---|
| nothing | every open clone of this project |
| `42 43 47` | those tasks. One with no clone yet can be started (step 2) |
| `resume` | carry on the newest saved run, in this chat or a new one |

You run the line. The person **only tests**: they try each build and say "it works", or what is wrong. Never make them wait for you, and never make them read a wall of text to find out what to do next.

The other skills do the parts: `${CLAUDE_SKILL_DIR}/../cw/clone.sh` makes a clone, /b and /r build and run, /merge lands and tidies. Read their SKILL.md files before you start. `.claude/flow.md` says how this project is checked, built, run and released.

## How to talk to the person

- Everything they need is in your turn's **last message**. What you write between steps is easily missed.
- A build's message is always this:

  ```
  **Build 2 of 5: 43, dark mode** (3 left after this)
  How to open it
  - [ ] Turn it on in Settings → the whole app changes at once
  - [ ] Close and reopen → it stays dark
  Being built now: 44
  ```
- **One build ahead, never more.** Build 3 starts when they start on build 2.
- **Nothing is left out silently.** Leaving a task out is their call.
- **Nothing is deleted before they agree to it.** A clone whose work has landed is the one exception.

## 1. Look

```bash
bash "${CLAUDE_SKILL_DIR}/clones.sh"            # every clone: ahead, behind, loose files, busy or not
bash "${CLAUDE_SKILL_DIR}/trial.sh" 42 43 47    # would these merge, stacked in this order? changes nothing
```

For each clone, read its task, its commits and `git diff --stat`, and the diff itself where two tasks touch the same part. The trial only finds clashes. Code that merges and then breaks is found by the check, as each one lands.

One that looks busy was touched in the last quarter of an hour. If that wasn't this chat or one of its agents, another chat may be at work in it: ask before you build it or change anything there.

## 2. Plan, then wait for "go"

One table with a row for **every** clone and task you found:

1. **Test and merge now.** Anything with a deadline first, then what is ready, then quick tests before long ones, then whatever avoids clashes.
2. **Merge without a test.** Nothing to try yet (behind a switch, waiting on a server). It rides in the last build.
3. **Left out**, each with its reason: still being worked on, doesn't build, waits on a decision. Ask about each one by name, your recommendation first.
4. **For the end.** Steps that don't block a build: accounts, servers, store pages.
5. **Already in main.** Only needs tidying up.

If they named a task that has no clone, offer to start it: make its clone, and give one background agent the clone and the /work skill as its brief. Three at once is a good start. They report back when they are done, each in its own time, and join the queue.

## 3. Write it down

After **every** step, rewrite `<main folder>/.git/flow/run-<date>-<time>.json`. A chat can only hold so much, and this file is how a run outlives its chat, so write it for someone who has read nothing else:

- each build: its task, clone folder, state (`next`, `building`, `ready`, `testing`, `passed`, `landed`), the commit it was built from, and the steps to try it
- the ledger: its clone, and each finding with its number, their own words, the build it was found in, and its state (`open`, `fixed`, `in build 4`, `tried`)
- the end list, what was left out and why, and one line on where things stand and what comes next

`resume` reads the newest one, looks again at the clones in it, and carries on. Background agents don't survive a new chat: start a new one from the ledger's open items.

When this chat is getting full, say so, finish writing the file, and tell the person to type `/pipeline resume` in a new one.

## 4. The loop

- **Give build N. Start build N+1**, in that task's own clone, the way /b does it, in the background. While they test by hand, run the automated tests on build N and tell them only what failed.
- **"It works": land it at once**, by the /merge skill's own steps: bring main in, check the two together, land, close the task, sweep the clone. Then update the file and give the next build. That one was made before this landed, so it doesn't have it yet. Don't rebuild for that: nobody waits, the check runs on every landing, and the last build is where they try it all together.
- **Something is wrong: it goes on the ledger**, not into a rebuild. Say it back in one line with its number. The build still passes and lands, unless they say it can't ship like that.

**The ledger.** Land the build first, so what needs fixing is in main. Then make a clone for the list (`clone.sh ledger`) and give it to **one** background agent: work only in that clone, and bring main into it before each new batch; never push main or release; read the code and the merged change first; the smallest fix that fits; one commit for each finding (`Ledger 3: what changed`); run `check` after each; report which are done, with steps to try each one. Later findings go to the same agent. **The next build to start takes in every fix that is ready** (merge the ledger branch into that clone first), so fixes ride along and never cost a build of their own.

## 5. The last build

When every task has passed and the ledger agent has reported:

1. Bring main into the ledger clone, run `check` on the whole thing, and build from there: every task and every fix together. The steps are the ledger's, plus one quick look at each task.
2. **While they try it, only collect.** Each finding goes on the ledger and gets fixed, but **nothing is built**. Say each one back in a line and end with: "Anything else? Tell me when that's everything and I'll make the build."
3. When they say that's everything, make **one** build with all of it. Its steps are only the new fixes and a quick look at the rest.
4. Again, until a round finds nothing. Then land the ledger, the way you landed the rest.

## 6. Wrap up

1. **Release**, if the project has a `release:` step: ask in one line first.
2. **The end list**, one item at a time, when they are ready.
3. **Tidy up with one yes.** Clones that landed are already gone. List whatever else is left behind, such as branches on the remote with no clone, and ask once. Sweep a clone with `${CLAUDE_SKILL_DIR}/../merge/sweep.sh`. Never delete the folder this chat runs in.
4. **Say what happened**: what landed, what is still open and why, what was left out.

Then stop for a break. The next sprint starts in a new chat.
````

## File: pipeline/clones.sh

````bash
#!/bin/bash
# clones.sh    List this project's open clones: how far along each one is, and whether it looks busy.
# Then the branches that are only on the remote, which another machine may be working on.
set -uo pipefail
home=$(git rev-parse --show-toplevel) || exit 2
from=$(git -C "$home" config --get flow.home || true); if [ -n "$from" ]; then home=$from; fi
main=$(sed -n 's/^main:[[:space:]]*\([^[:space:]]*\).*/\1/p' "$home/.claude/flow.md" 2>/dev/null | head -1)
[ -n "$main" ] || main=$(git -C "$home" symbolic-ref --quiet --short refs/remotes/origin/HEAD 2>/dev/null | sed 's|^origin/||'); [ -n "$main" ] || main=$(git -C "$home" branch --show-current)
git -C "$home" fetch --quiet --prune origin 2>/dev/null
top=$(git -C "$home" rev-parse --verify --quiet "refs/remotes/origin/$main" || git -C "$home" rev-parse "refs/heads/$main")
now=$(date +%s); seen=" $main "
ago() { local m=$(( (now - $1) / 60 )); if [ $m -lt 60 ]; then echo "$m min"; elif [ $m -lt 2880 ]; then echo "$((m / 60)) h"; else echo "$((m / 1440)) days"; fi; }
mtime() { stat -c %Y "$1" 2>/dev/null || stat -f %m "$1" 2>/dev/null; }   # Linux first: there, -f asks about the whole disk
echo "main folder: $home ($main)"
dirty=$(git -C "$home" status --porcelain --untracked-files=no | wc -l | tr -d ' ')
[ "$dirty" = 0 ] || echo "  it has $dirty changed files that aren't committed: nothing can merge until they are"
for d in "$home"-*/; do
  d=${d%/}; [ -d "$d/.git" ] || continue
  [ "$(git -C "$d" config --get flow.home || true)" = "$home" ] || [ "$(git -C "$d" remote get-url origin 2>/dev/null)" = "$home" ] || continue
  b=$(git -C "$d" branch --show-current); seen="$seen$b "
  git -C "$home" fetch --quiet --no-tags "$d" HEAD || continue; tip=$(git -C "$home" rev-parse FETCH_HEAD)
  set -- $(git -C "$home" rev-list --left-right --count "$top...$tip")
  n=$(git -C "$d" status --porcelain | wc -l | tr -d ' '); st=$(git -C "$d" stash list | wc -l | tr -d ' ')
  last=$(git -C "$d" log -1 --format=%ct); edit=$last
  while IFS= read -r -d '' f; do t=$(mtime "$d/$f"); if [ -n "$t" ] && [ "$t" -gt "$edit" ]; then edit=$t; fi; done < <(git -C "$d" ls-files -z --modified --others --exclude-standard | head -c 60000)
  echo; echo "$(basename "$d")  on branch ${b:-(none)}"
  echo "  $2 ahead of $main, $1 behind; $n files not committed$([ "$st" = 0 ] || echo "; $st stashed"); last commit $(ago "$last") ago, last edit $(ago "$edit") ago$([ $((now - edit)) -lt 900 ] && echo "  (looks busy)")"
  git -C "$home" log --format='  - %s' -n 4 "$top..$tip"
done
git -C "$home" for-each-ref --format='%(refname:lstrip=3) %(committerdate:unix)' refs/remotes/origin --no-merged "$top" | while read -r b t; do
  case "$seen" in *" $b "*) ;; *) [ "$b" = HEAD ] || printf '\n%s  only on the remote, last commit %s ago\n' "$b" "$(ago "$t")";; esac
done
````

## File: pipeline/trial.sh

````bash
#!/bin/bash
# trial.sh <task or clone folder>…    Would these merge, in this order? Tries it in a throwaway copy.
# Nothing in the clones or the main folder changes. Edits that aren't committed count too,
# except files git hasn't been told about yet.
set -uo pipefail
home=$(git config --get flow.home || git rev-parse --show-toplevel 2>/dev/null)
where() { if [ -d "$home-$1/.git" ]; then echo "$home-$1"; else echo "$1"; fi; }
first=$(cd "$(where "${1:?usage: trial.sh <task or clone folder>…}")" && git rev-parse --show-toplevel) || exit 2
home=$(git -C "$first" config --get flow.home) || exit 2; main=$(git -C "$first" config --get flow.main || echo main)
tmp=$(mktemp -d); trap 'rm -rf "${tmp:?}"' EXIT; t="$tmp/t"
git clone --quiet --local --no-checkout "$home" "$t" 2>/dev/null || git clone --quiet --no-hardlinks --no-checkout "$home" "$t" || exit 2
git -C "$t" fetch --quiet "$home" "+refs/remotes/origin/$main:refs/heads/trial" 2>/dev/null || git -C "$t" fetch --quiet "$home" "+refs/heads/$main:refs/heads/trial" || exit 2
git -C "$t" checkout --quiet trial
for kv in user.name=trial user.email=trial@localhost commit.gpgsign=false core.hooksPath=/dev/null; do git -C "$t" config "${kv%%=*}" "${kv#*=}"; done
bad=0
for c in "$@"; do
  c=$(cd "$(where "$c")" && git rev-parse --show-toplevel) || { bad=1; continue; }
  now=$(git -C "$c" stash create 2>/dev/null); [ -n "$now" ] || now=$(git -C "$c" rev-parse HEAD)
  git -C "$c" update-ref refs/flow/trial "$now"; git -C "$t" fetch --quiet --no-tags "$c" refs/flow/trial; got=$?; git -C "$c" update-ref -d refs/flow/trial
  [ $got = 0 ] || { bad=1; continue; }
  if git -C "$t" merge --quiet --no-ff -m "$(basename "$c")" FETCH_HEAD >/dev/null 2>&1; then echo "$(basename "$c"): merges cleanly"
  else
    bad=1; echo "$(basename "$c"): clashes with $main or with one before it, in:"; git -C "$t" diff --name-only --diff-filter=U | sed 's/^/  /'
    git -C "$t" merge --abort 2>/dev/null || git -C "$t" reset --quiet --hard
  fi
done
exit $bad
````
