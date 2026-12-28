#!/bin/bash
# Puts the site live: make/deploy.sh. What is committed goes, nothing else. A push to GitHub deploys nothing.
set -euo pipefail
here=$(cd "$(dirname "$0")/.." && pwd); cd "$here"
[ -z "$(git status --porcelain)" ] || { echo "Commit first: what isn't committed wouldn't go." >&2; exit 1; }
git push -q origin HEAD:main   # looked through for private words by the pre-push hook
t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
git archive HEAD | tar -x -C "$t" --one-top-level=src 2>/dev/null || { mkdir -p "$t/src"; git archive HEAD | tar -x -C "$t/src"; }
node "$t/src/make/site.mjs" "$t/out"
cp ~/.local/share/pxlshpr-site/record/out/*.json "$t/out/record/"   # the record as it is now; the pages read a fresher one from the branch `live`
cd "$t/out"; vercel link --project pxlshpr --yes >/dev/null 2>&1; vercel --prod --yes 2>&1 | tail -3
