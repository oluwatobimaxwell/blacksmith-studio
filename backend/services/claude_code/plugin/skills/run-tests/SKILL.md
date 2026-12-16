---
name: run-tests
description: Run the tests for the code changed on this branch and fix what fails.
---

Find the tests that cover the code changed on this branch (`git diff origin/HEAD...` shows the change) and run them.

- If something needs setting up first (dependencies, a database), do the least that makes the tests run. PostgreSQL starts with `start-postgres`.
- If a test fails, find out why. Fix the code when the change broke it; say so when the test itself is wrong, and ask before changing it.

Reply with what ran, what failed and what you fixed.
