"""What sprints does when something elsewhere in the app changes, and what it says when a sprint or ticket does."""

from __future__ import annotations

from django.dispatch import Signal, receiver

from apps.sandboxes.signals import sandbox_freed

__all__ = ['connect', 'sprint_committed', 'sprint_completed', 'sprint_started', 'task_closing', 'tasks_written']

#: Each sent with `sprint`, inside the change that moved it: a listener that fails undoes the move.
sprint_committed = Signal()
sprint_started = Signal()
sprint_completed = Signal()

#: Sent with `task` before its checks for Done: a listener that raises `TaskMutationError` keeps it open.
task_closing = Signal()

#: Sent with `sprint` and the new `tasks` as they are written to it, in the same transaction.
tasks_written = Signal()


@receiver(sandbox_freed, dispatch_uid='sprints.wake_waiting_run')
def _wake_waiting_run(sender, sandbox, **kwargs) -> None:
    """A machine may be free: the run that has waited longest gets it."""
    from apps.sprints.services.task_work.run_waker import RunWaker

    RunWaker().wake_next()


def connect() -> None:
    """Importing this module registers the receivers; the explicit hook
    mirrors `apps.projects.signals` so `ready()` reads as intent."""
