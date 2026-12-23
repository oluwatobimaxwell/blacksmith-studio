from __future__ import annotations

from django.db import transaction

from apps.projects.access import ProjectAccess
from apps.sprints.models import CLOSED_STATUSES, SprintEventAction, Task
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.audit import record_event
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.flow.services.flow_entry import FlowEntry
from apps.sprints.flow.services.flow_mode import FlowMode


class FlowUrgent:
    """One open ticket per Flow board marked urgent, by somebody who manages its sprints: it enters any stage over the
    limit and sorts first, and still passes every gate."""

    @transaction.atomic
    def mark(self, *, actor: ActorContext, task: Task) -> Task:
        return self._set(actor, task, urgent=True)

    @transaction.atomic
    def clear(self, *, actor: ActorContext, task: Task) -> Task:
        return self._set(actor, task, urgent=False)

    @staticmethod
    def _set(actor: ActorContext, task: Task, *, urgent: bool) -> Task:
        project = task.sprint.project
        FlowMode.require(project)
        ProjectAccess.require_can_manage_sprints(actor.user, project)
        FlowEntry.lock(task)
        if task.expedite == urgent:
            return task
        if urgent and task.status in CLOSED_STATUSES:
            raise TaskMutationError('This ticket is closed, so it cannot be urgent.')
        other = (
            Task.objects.filter(sprint_id=task.sprint_id, expedite=True)
            .exclude(status__in=CLOSED_STATUSES)
            .exclude(pk=task.pk)
            .values_list('code', flat=True)
            .first()
        )
        if urgent and other:
            raise TaskMutationError(f'{other} is urgent already. Only one ticket at a time can be.')
        task.expedite = urgent
        task.save(update_fields=['expedite', 'updated_at'])
        record_event(
            sprint=task.sprint,
            task=task,
            action=SprintEventAction.TASK_UPDATED,
            actor=actor,
            payload={'changes': {'urgent': {'from': not urgent, 'to': urgent}}},
        )
        return task
