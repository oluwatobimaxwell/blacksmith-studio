"""`TaskUnlockService` — staff opening a task ahead of its turn."""

from __future__ import annotations

from django.db import transaction
from django.utils import timezone

from apps.sprints.models import SprintEventAction, Task
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.audit import record_event
from apps.sprints.services.exceptions import SprintAccessDenied

__all__ = ['TaskUnlockService']


class TaskUnlockService:
    """For a developer stuck behind a task they cannot finish. Staff only,
    and written to the task's activity so the trail says why it opened."""

    @transaction.atomic
    def unlock_early(self, *, actor: ActorContext, task: Task) -> Task:
        if actor.user is None or not actor.user.is_staff:
            raise SprintAccessDenied('Only staff can open a task early.')
        if task.unlocked_early_at is not None:
            return task
        task.unlocked_early_at = timezone.now()
        task.unlocked_early_by = actor.user
        task.save(update_fields=['unlocked_early_at', 'unlocked_early_by', 'updated_at'])
        record_event(sprint=task.sprint, task=task, action=SprintEventAction.TASK_UNLOCKED, actor=actor)
        return task
