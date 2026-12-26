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
