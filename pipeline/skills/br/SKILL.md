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
