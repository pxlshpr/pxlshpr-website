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
