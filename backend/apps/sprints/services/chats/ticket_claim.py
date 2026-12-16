"""`TicketClaim` — a ticket taken up to be worked: owned by whoever handed it on when nobody does, and a teammate put on
it when none is."""

from __future__ import annotations

import logging

from apps.sprints.models import Task
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.tasks.task_service import TaskService

__all__ = ['TicketClaim']

logger = logging.getLogger(__name__)


class TicketClaim:
    def __init__(self, tasks: TaskService | None = None) -> None:
        self._tasks = tasks or TaskService()

    def of(self, user, task: Task) -> Task:
        """A project whose teammates are off keeps it without one, and the chat's own teammate works it."""
        actor = ActorContext(user=user)
        if task.assignee_user_id is None:
            task = self._tasks.assign_task(actor=actor, task=task, user_id=user.pk, agent_slug=task.assignee_agent_slug or '')
        if not task.assignee_agent_slug:
            try:
                task = self._tasks.assign_teammate(actor=actor, task=task, agent_slug=None)
            except TaskMutationError as refused:
                logger.info('No teammate for task %s: %s', task.pk, refused)
        return task
