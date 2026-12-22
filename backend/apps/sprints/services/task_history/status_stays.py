"""Every status a ticket left, and when it entered it, from the ticket's status-change events.

A ticket's first status starts at its creation; each change ends the status it names as `from` and starts the next.
"""

from __future__ import annotations

from datetime import datetime

from django.db.models import QuerySet

from apps.sprints.models import SprintEvent, SprintEventAction, Task
from apps.sprints.services.task_history.status_stay import StatusStay


class StatusStays:
    def ended_within(self, *, tasks: QuerySet[Task], start: datetime, end: datetime) -> list[StatusStay]:
        changes = SprintEvent.objects.filter(action=SprintEventAction.TASK_STATUS_CHANGED)
        moved = tasks.filter(events__in=changes.filter(created_at__gte=start, created_at__lt=end)).distinct()
        created = dict(moved.values_list('id', 'created_at'))
        rows = (
            changes.filter(task_id__in=created, created_at__lt=end)
            .order_by('task_id', 'created_at', 'id')
            .values_list('task_id', 'created_at', 'payload')
        )
        stays: list[StatusStay] = []
        entered: dict = {}
        for task_id, changed_at, payload in rows:
            entered_at = entered.get(task_id, created[task_id])
            entered[task_id] = changed_at
            status = (payload or {}).get('from')
            if status and changed_at >= start:
                stays.append(StatusStay(task_id=task_id, status=status, entered_at=entered_at, left_at=changed_at))
        return stays
