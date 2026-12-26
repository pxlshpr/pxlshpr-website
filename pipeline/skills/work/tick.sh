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
