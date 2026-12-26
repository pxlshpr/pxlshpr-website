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
