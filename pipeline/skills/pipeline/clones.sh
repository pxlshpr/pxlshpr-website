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
