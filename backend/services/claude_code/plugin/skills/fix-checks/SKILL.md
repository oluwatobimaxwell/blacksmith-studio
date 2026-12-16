---
name: fix-checks
description: Fix the CI checks that failed on this branch's pull request, and push the fix.
---

Fix the CI checks that failed on this branch's pull request.

1. Read what failed with your `ci_report` tool.
2. Decide whether the code is the cause. If it is, fix the cause in the code; never change a check, skip a test or loosen a rule to make it pass.
3. Run the tests that cover what you changed, then push to the branch.
4. Call `ci_report` again to see where the checks stand. Do not wait for checks still running.

If the failure is outside the code, such as the CI account out of minutes or over its spending limit, a runner or service that is down, or a missing secret or permission, no edit will fix it: change nothing, undo anything you tried, and end with two sentences for the owner, what stopped the checks and what they need to do about it.

Reply with what failed, what you changed, and where the checks stand now.
