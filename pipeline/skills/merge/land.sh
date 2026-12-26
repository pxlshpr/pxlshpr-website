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
