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
