# The agent sessions app

Planned, not started. Everything about a person's working sessions with an agent leaves `apps/sprints` for a new
`apps/agent_sessions`, so sprints keeps to sprints and tickets, and a session is not described in terms of a sprint.

## What moves

**Models.** `ProjectSession`, `SessionTicket`, and the conversation machinery a ticket's chat and a session share:
`TaskRun` (with `RunPhase`, `RunStopReason`, `TaskRunTrail`, `TaskRunUsage`), `TaskMessage` and
`TaskMessageAttachment`, `TaskPush`, `TaskChat`.

Stays in sprints: `Sprint`, `Task` and their records, and the checks on the work (`QaCase`, `CodeNote`, `DesignNote`,
`DesignReview` and their parts). Those keep their nullable `session` foreign key, now to `agent_sessions.ProjectSession`.

**Services.** `services/chats` (session service, hand-overs, `TaskToChat`, `TicketBrief`, `TicketClaim`,
`SessionTickets`, task messages, uploads, privacy, picture links), `services/runs`, `services/task_work` (the turn
pipeline, run inbox, waker, heartbeat, salvage, session ending, prompts).

**Views and URLs.** `views/project_session.py` and its mixins that only a session uses (`session_tickets.py`),
`views/task_chat.py`, `views/task_messages.py`, `views/chat_picture.py`, `urls/project_sessions.py`,
`urls/chat_pictures.py`. The mixins a ticket and a session share (pull request, pushes, branch, QA, reviews, server
commands, sandboxes, usage) move with the machinery, and `TaskViewSet` imports them from the new app.

**Realtime and tasks.** The session and run channels, and the Celery tasks that drive turns.

## How

- **Keep every table.** Each moved model sets `db_table` to its current name (`sprints_projectsession`, …).
- **State-only migrations.** In `agent_sessions/0001`, `SeparateDatabaseAndState` creates the models in state with no
  database operations; the matching `sprints` migration deletes them from state only. Every foreign key that points at
  a moved model (in sprints, github `PullRequest`, deployments `ServerCommand`, sandboxes `Sandbox`) gets a state-only
  `AlterField` to the new label, in a migration that depends on `agent_sessions/0001`.
- **Content types and permissions.** Rename the `django_content_type` rows' `app_label` in a data migration, so
  admin history and generic relations keep pointing at the same rows.
- **No behaviour change.** Same API paths, same operation ids, same realtime events, same Celery task names (keep
  `name=` on each so queued tasks still resolve after deploy).

## Phases

1. `ProjectSession` and `SessionTicket`, with the session-only services, views and URLs.
2. The shared conversation models and their services, with sprints importing from the new app.
3. Realtime channels and Celery tasks; then remove the old import paths.

Each phase is its own commit, verified by the full backend suite, `makemigrations --check` clean, and a migrate from a
copy of production on a fresh database.

## Risks

- A foreign key missed in state shows up only as a migration that `makemigrations` wants to write: `--check` catches it.
- A Celery task renamed by the move leaves queued work unresolved: names are pinned.
- Import cycles between sprints and agent sessions: sprints may import agent sessions; agent sessions reaches tickets
  only through `Task` and `TaskService`, lazily where a cycle would form.
