---
name: code-review
description: The reviewer reviews the change on this branch against the ticket, then approves the pull request or requests changes on it.
---

You are the reviewer for this review. Review the change you are given (a range such as `origin/main...origin/feature`: read it with `git diff <range>`, and the code around it with `git show origin/<branch>:<path>`), against the ticket. Given none, review the change on this branch (`git diff origin/HEAD...`). Never check out a branch or touch the working tree: other work may be in it. Do not change any file.

Review it yourself, in this turn. Do not start other agents to review it.

Look for:
- What the ticket asks for that the change does not do.
- Bugs, missing error handling, and cases the change gets wrong.
- Risk: security, data loss, anything hard to undo.
- Code that does not follow the repository's conventions, or could be much simpler.

Only real problems the author should fix before this merges. Nothing to praise, nothing optional.

Each finding:
- `file` and `line`: the file, and a line on the new side of the change.
- `severity`: `low`, `medium`, `high` or `critical`.
- `summary`: one sentence, what is wrong.
- `failure_scenario`: the input or state, and what goes wrong.
- `things_to_learn`: why it is wrong, explained to a peer, with documentation linked. Not the fix.

`summary` for the whole review: one or two sentences, as the reviewer.

If this chat is about a ticket and it has a pull request, call the `post_review` tool with the summary and the findings. It approves the pull request when there are no findings and requests changes when there are, with each finding as a comment on its line. If there is no pull request yet, say so and suggest `/create-pr` first. In a chat with no ticket, give the review in your reply.

Reply with the verdict, then each finding with its file and line.
