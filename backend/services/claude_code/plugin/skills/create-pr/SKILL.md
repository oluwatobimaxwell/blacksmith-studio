---
name: create-pr
description: Open a pull request from the changes on this branch, linked to the ticket or the chat, or one per ticket when the developer wants them apart.
---

Open a pull request for this work, then link it to the ticket, or to this chat when there is no ticket.

1. If there is work not yet pushed, commit it and `git push` the branch. This is the one time you push yourself.
2. If this chat works more than one ticket, ask with `AskUserQuestion` whether they all go in one pull request or each in its own. Do as they answer.
3. One pull request, for the ticket, the chat, or all of the chat's tickets:
   - If `gh pr view` shows a pull request already open for the branch, use that one.
   - Otherwise run `gh pr create` against the branch this one is cut from (`--base`), when you were told one, or the default branch, with a clear title (the ticket codes first, when there are any) and a description of what changed and why, in a few lines.
   - Call the `link_pull_request` tool with no arguments.
4. A pull request per ticket:
   - For each ticket, cut a branch named after the chat's branch and the ticket's code (`<branch>-<code>`, lower case) from the base, and bring over only the commits for that ticket (`git cherry-pick`). If a commit holds the work of more than one ticket, say so and ask how to split it before going on.
   - Push each branch and run `gh pr create` from it, titled with the ticket's code first.
   - Call the `link_pull_request` tool once per ticket, with `ticket` (its code) and `branch` (the branch you pushed).
5. Ask with `AskUserQuestion` whether to send the work to the reviewer now or keep working on it. Call `request_review` only when they answer to send it, with `ticket` for one ticket's own pull request.

Reply with each pull request's link, then the question.
