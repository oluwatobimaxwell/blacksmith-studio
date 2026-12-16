---
name: test-cases
description: Write the test cases the developer runs to confirm the change, and save them to the QA checklist of the ticket, or of this chat when there is no ticket.
---

Write test cases for this change, as a QA engineer would. Do not change any file.

1. Call the `read_test_cases` tool to see the cases already on the checklist. Write only cases they do not already cover.
2. Read the ticket, or what the developer asked for in this chat, and the change on this branch (`git diff origin/HEAD...`).
3. Write the test cases the developer will run by hand to confirm the change works, each one a person can follow without reading the code:
   - `kind`: `ticket` for what the ticket (or the chat) asks for, `regression` for something that worked before and the change may have broken.
   - `title`: short, what is being checked.
   - `where`: the screen, route or endpoint, as the code names it.
   - `steps`: numbered steps.
   - `expected`: what should happen.
   - `why`: for a regression case, what changed and what else it touches; otherwise empty.
   - `grounds`: the files you wrote it from.
   - `ticket`: in a chat that works tickets, the code of the ticket the case checks (a regression case too, for the ticket whose change it guards). Leave it out for a ticket's own studio, or a chat with no tickets.
   Cover what was asked for first, then the edge cases. At most 12 cases.
4. Call the `save_test_cases` tool with the cases, so they appear on the QA checklist.

Reply in one line with how many cases you added. Do not list them: the chat shows them as a card under your reply.
