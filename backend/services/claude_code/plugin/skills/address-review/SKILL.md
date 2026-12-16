---
name: address-review
description: Change the code for what the pull request's reviewers asked for.
---

Act on the review of this branch's pull request.

1. Read the review with `gh pr view --comments` and the comments on lines with `gh api repos/{owner}/{repo}/pulls/{number}/comments`. Skip comments that are resolved or outdated.
2. For each change asked for, make it. When a comment is a question, answer it in your reply rather than changing code.
3. When you disagree with a comment, or it is unclear, do not change the code for it. Say why in your reply and ask.
4. Run the tests that cover what you changed.

Do not reply on GitHub or resolve the comments there. Reply here with each comment, what you did about it, and what you left and why.
