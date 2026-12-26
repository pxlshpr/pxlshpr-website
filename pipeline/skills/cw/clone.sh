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
