---
name: code-notes
description: Change what the review comments on the code asked for, and mark each comment addressed once its fix is pushed.
---

Act on the review comments left on the lines of this change.

1. Read the comments with the `read_code_notes` tool, unless the message quoted them. Each has a ref, the file and lines it is on, the lines as they read when it was written, and what to change.
2. Find each comment's lines. The file may have moved on since: look for the quoted lines, not only the line numbers. A comment on lines the change removed is about what was taken out.
3. Make each change, or answer the question it asks in your reply.
4. Commit and push the fixes.
5. For each comment you fixed, call `mark_code_note` with its ref and `addressed`, so the reviewer confirms it. Mark one that needs no change `resolved`, and say why. Leave a comment you did not fix open, and say why in your reply.

Reply with each comment, what you changed for it, and any you left.
