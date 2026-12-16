---
name: update-pr
description: Rewrite the pull request's title and description to match the change as it stands.
---

Bring this branch's pull request description up to date.

1. Find the pull request with `gh pr view`. If there is none, say so and stop.
2. Read the whole change with `git diff origin/HEAD...` and the commits with `git log origin/HEAD..`.
3. Write a clear title (the ticket code first, when it has one) and a description of what changed and why, in a few lines, with anything a reviewer should check first.
4. Save both with `gh pr edit --title … --body …`.

Reply with the new title and description.
