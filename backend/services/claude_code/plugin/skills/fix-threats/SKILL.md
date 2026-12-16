---
name: fix-threats
description: Verify the project's open security findings, fix the real ones worst first, check nothing broke, open a pull request, and advise muting the rest with reasons.
---

Fix what the project's security scans found, on this chat's branch. If the message lists threats with their finding ids (they were dragged in from the Security center), work on exactly those and nothing else; if the developer named findings another way, those; otherwise the open ones, worst first.

1. Call `security_findings`, then `read_security_finding` for each one you work on.
2. Verify each one before changing anything. Read the code it points at and decide whether it is real here:
   - A vulnerable package: is it installed for production or only for development, and does the code reach the vulnerable function?
   - A secret: is it a live credential, or a placeholder, a test key or an example?
   - Unsafe configuration or code: can it be reached from outside, and does it run where it matters?
   - Live infrastructure: is it what the environment runs now?
   One that is not real here you leave alone: note why, with the file and lines that show it.
3. Fix the real ones with the smallest change that clears each:
   - A vulnerable package: upgrade it to the fixed version the finding names, or the nearest one above it, through the project's package manager so the lockfile changes with it. Read the package's changelog for breaking changes and update the code that uses it.
   - A secret in the code: move it to a setting read from the environment, and tell the developer to revoke it where it was made and set the new one themselves. Never print or write a secret's value.
   - Unsafe configuration or code: change it as the finding describes.
   - Live infrastructure: change the Compose file or Dockerfile when the fix is there; otherwise say what to change and where.
4. Make sure nothing broke: install what the change needs, then run the project's tests, its type checks and its build for the code you touched. PostgreSQL starts with `start-postgres`. Fix what your change broke; ask before changing a test.
5. Open a pull request as the `create-pr` skill says, listing each finding it clears with its severity, and what you ran to check it.

Reply with:
- What you verified and fixed, what you ran and how it went, and the pull request's link.
- Each finding you judged not real here, with why, and that you advise muting it with that reason. Ask whether to mute them; mute with `mute_security_findings` only once they agree.

Say the fixed findings close once a scan of the default branch no longer finds them, after the pull request is merged.
