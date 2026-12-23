from __future__ import annotations

from django.db import transaction
from django.utils import timezone

from apps.sprints.models import CLOSED_STATUSES, SprintEventAction, Task
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.audit import record_event
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.flow.services.flow_entry import FlowEntry
from apps.sprints.flow.services.flow_mode import FlowMode


class FlowBlock:
    """A Flow ticket marked blocked, with what blocks it, or cleared. It keeps its stage and its place in the count:
    Flow does not use the blocked status, which loses where the ticket was. Anyone on the project."""

    @transaction.atomic
    def block(self, *, actor: ActorContext, task: Task, reason: str) -> Task:
        reason = reason.strip()
        if not reason:
            raise TaskMutationError('Say what blocks the ticket.')
        return self._set(actor, task, reason)

    @transaction.atomic
    def unblock(self, *, actor: ActorContext, task: Task) -> Task:
        return self._set(actor, task, '')

    @staticmethod
    def _set(actor: ActorContext, task: Task, reason: str) -> Task:
        FlowMode.require(task.sprint.project)
        FlowEntry.lock(task)
        if task.status in CLOSED_STATUSES:
            raise TaskMutationError('This ticket is closed, so nothing blocks it.')
        if reason == task.blocked_reason:
            return task
        before = task.blocked_reason or None
        task.blocked_reason = reason
        task.blocked_at = timezone.now() if reason else None
        task.save(update_fields=['blocked_reason', 'blocked_at', 'updated_at'])
        record_event(
            sprint=task.sprint,
            task=task,
            action=SprintEventAction.TASK_UPDATED,
            actor=actor,
            payload={'changes': {'blocked': {'from': before, 'to': reason or None}}},
        )
        return task
