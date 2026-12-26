# The Tasks part of `.claude/flow.md`

/work reads a task and moves it to Doing, the build moves it to Testing, /merge closes it. Those are the only things a task manager has to do. Copy the one the person uses, and try `read` on a real task before you save it.

## GitHub Issues (the default)

Needs the `gh` command, signed in (`gh auth status`). Make the two labels once, if `gh label list` doesn't show them: `gh label create doing --color FBBF24` and `gh label create testing --color C084FC`.

```markdown
kept in: GitHub Issues
read: gh issue view N --json number,title,body,labels,comments,url
doing: gh issue edit N --add-label doing
testing: gh issue edit N --remove-label doing --add-label testing
done: gh issue close N --reason completed
to do: gh issue edit N --remove-label doing --remove-label testing
comment: gh issue comment N --body "…"
```

Read with `--json`: when the output isn't a terminal, `--comments` prints only the comments. Pictures are links in the text; download them and look.

## Linear

Once, in a terminal: `claude mcp add --transport http --scope user linear-server https://mcp.linear.app/mcp`, then type `/mcp` in Claude Code to sign in.

```markdown
kept in: Linear, team APP
read: the linear-server tools: get issue APP-N, with its comments and attachments
doing: set its state to In Progress
testing: set its state to In Review
done: set its state to Done
to do: set its state to Todo
```

Write down the state names the team really uses.

## Jira

Once: `claude mcp add --transport http --scope user atlassian https://mcp.atlassian.com/v2/mcp`, then `/mcp` to sign in.

```markdown
kept in: Jira, project APP
read: the atlassian tools: getJiraIssue APP-N (getAccessibleAtlassianResources gives the cloudId it needs)
doing: transitionJiraIssue to In Progress (listJiraIssueTransitions gives the ids)
testing: transitionJiraIssue to In Review
done: transitionJiraIssue to Done
to do: transitionJiraIssue to To Do
```

## Notion

Once: `claude mcp add --transport http --scope user notion https://mcp.notion.com/mcp`, then `/mcp` to sign in.

```markdown
kept in: Notion, the database "Tasks" (its URL)
read: the notion tools: find the page whose ID or number is N, and read all of it
doing: set Status to Doing
testing: set Status to Testing
done: set Status to Done
to do: set Status to To do
```

## Nothing at all

```markdown
kept in: nowhere. The line the person types is the task
```

Put that line at the top of your first commit's message, so /merge and /pipeline can still see what the clone is for.

## A text file

`tasks.md` in the main folder. Every clone carries an old copy of it, from the day it was made. Never read or change that one, or two chats will see two different lists.

```markdown
kept in: tasks.md in the main folder (git config flow.home), never a clone's own copy
read: the line with N after its box, and the indented lines under it
doing: bash ~/.claude/skills/work/tick.sh N doing
testing: bash ~/.claude/skills/work/tick.sh N testing
done: bash ~/.claude/skills/work/tick.sh N done
to do: bash ~/.claude/skills/work/tick.sh N to-do "why, if there is a reason"
```

(If the skills are inside the project, it is `.claude/skills/work/tick.sh`.) `tick.sh` changes that one line in the main folder's copy, commits only that file and pushes it. The list looks like this (`[ ]` to do, `[/]` doing, `[?]` testing, `[x]` done):

```markdown
- [ ] 42 Search by photo
      Let people find an item with a picture of it.
- [/] 43 Dark mode
- [x] 41 Faster first open
```
