---
name: design-notes
description: Change what the design review's notes asked for, and mark each note addressed once its fix is pushed.
---

Act on the design review's notes on this ticket, or on this chat when there is no ticket.

1. Read the notes with the `read_design_notes` tool, unless the message quoted them. Each has an id, the page and width the reviewer saw it at, and what to change.
2. A note with a picture has it attached to the message as `design-note-<start of its id>.png`. Open it: boxes, arrows and labels on it show where the problem is.
3. Make each change. Check it at the width the note gives: a note seen on a phone is about the narrow layout.
4. Commit and push the fixes.
5. For each note you fixed, call `mark_design_note` with its id and `addressed`, so the reviewer confirms it. Leave a note you did not fix open, and say why in your reply.

Reply with each note, what you changed for it, and any you left.
