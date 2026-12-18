"""`AppTicketWriter` — an app making and changing tickets, for the person its token acts for, as they could."""

from __future__ import annotations

from typing import Any

from django.db import transaction

from apps.sprints.models import Sprint, Task
from apps.sprints.services import TaskService
from apps.sprints.services.actor import ActorContext
from apps.sprints.utils.mutation_attempt import MutationAttempt
from apps.studio_apps.tokens import AppCaller

__all__ = ['AppTicketWriter']


class AppTicketWriter:
    """Through `TaskService`, so a ticket an app writes is checked, numbered, audited and announced as one a person
    writes, and refused as theirs would be."""

    def __init__(self, caller: AppCaller) -> None:
        self._service = TaskService()
        self._actor = ActorContext(user=caller.user)

    def create(self, *, sprint: Sprint, **fields: Any) -> Task:
        return MutationAttempt.run(lambda: self._service.create_task(actor=self._actor, sprint=sprint, **fields))

    @transaction.atomic
    def update(self, task: Task, *, status: str | None = None, **fields: Any) -> Task:
        """Its fields and status change together, or neither does."""
        if fields:
            task = MutationAttempt.run(lambda: self._service.update_task(actor=self._actor, task=task, **fields))
        if status is not None and status != task.status:
            task = MutationAttempt.run(
                lambda: self._service.set_task_status(actor=self._actor, task=task, status=status)
            )
        return task
