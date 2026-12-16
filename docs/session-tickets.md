# Session tickets

A codebase chat (project session) works several tickets. A ticket is picked from the composer and handed to the chat
it is in; the details panel lists every ticket the chat has worked.

## Decisions

- One session, many tickets. They share the session's branch and pull request.
- A ticket handed in moves to In progress, through `set_task_status` as the person, so the board's rules hold; a
  refusal is logged, never raised into the work.
- When the session's pull request is linked, it is linked to every ticket of the session, and each still in To do or
  In progress moves to In review as work moving on by itself (`TaskStageRouter.move`): no per-ticket gate or code
  review, since the pull request is reviewed once, as the session's.
- The link is a record of its own, `SessionTicket` (session, ticket, who handed it in, when). Later, a ticket may run
  in a sub-session: a new Claude Code session in the session's own sandbox, never a new sandbox. That adds its Claude
  Code session id and branch to the record; today both are absent and the ticket is worked in the main session.
- A ticket dropped on the panel still starts a new chat, and is recorded on it the same way.

## Phases

1. **Backend link and hand-in.** `SessionTicket` model and migration. `SessionTickets` service: claim the ticket
   (as `TaskToChat` does), record it, move it to In progress, send its brief in the chat. `TaskToChat` records its
   ticket on the new chat. Endpoints: `GET /project-sessions/<id>/tickets/`, `POST /project-sessions/<id>/tickets/`
   (`task`, `note`, `upload_ids`).
2. **Pull request to tickets.** Linking the session's pull request links it to each of its tickets and moves them to
   In review.
3. **Composer picker.** A `search` filter on the tasks list. A Ticket tool in the composer's tray, in a codebase chat
   only: search the project's open tickets, pick one, and it waits above the box as a chip; sending hands it in with
   the words written.
4. **Panel.** A Tickets section in the codebase studio's details: each ticket's code, title and status, opening it.
   Refreshed when a ticket is handed in and when the pull request changes.

## Not now

- Asking whether to start a ticket in a new session.
- Sub-sessions in the main sandbox.
- A ticket worked in two sessions at once: allowed, each records it.
