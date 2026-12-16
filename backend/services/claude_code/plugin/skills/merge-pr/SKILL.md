---
name: merge-pr
description: Merge the pull request of this ticket or chat, when the developer asks and it may merge.
---

Merge the pull request only when the developer asks you to.

1. If there is work not yet pushed, say so and ask whether it belongs in this pull request before merging. Pushing now changes what was reviewed.
2. Call the `merge_pull_request` tool. Never merge with `gh`: the tool merges only once the ticket may close, every CI check has passed and GitHub can merge it, and merging closes the ticket.
3. If it refuses, tell the developer what has to happen first, in its words. When checks failed, offer to fix them (`ci_report` says what failed). When the branch is behind or has conflicts, offer to bring it up to date.

Reply with what happened: merged into which branch, or what stands in the way.
