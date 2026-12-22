"""Every status a ticket left inside a window, and when it entered it, from the ticket's status history.

A stay is counted only when its start is on record: the change (or the creation) that put the
ticket in that status. A ticket whose earlier history is missing gives no stay for that status
rather than one guessed from its creation.
"""

from __future__ import annotations

from datetime import datetime

from django.db.models import QuerySet

from apps.sprints.models import Task, TaskStatusChange
from apps.sprints.services.task_history.status_stay import StatusStay


class StatusStays:
    def ended_within(self, *, tasks: QuerySet[Task], start: datetime, end: datetime) -> list[StatusStay]:
        history = TaskStatusChange.objects.filter(task__in=tasks)
        moved = history.filter(changed_at__gte=start, changed_at__lt=end).exclude(from_status='').values('task_id')
        rows = (
            history.filter(task_id__in=moved, changed_at__lt=end)
            .order_by('task_id', 'changed_at', 'id')
            .values_list('task_id', 'from_status', 'to_status', 'changed_at')
        )
        stays: list[StatusStay] = []
        entered: dict = {}
        for task_id, from_status, to_status, changed_at in rows:
            entry = entered.get(task_id)
            if entry and from_status and entry[0] == from_status and changed_at >= start:
                stays.append(StatusStay(task_id=task_id, status=from_status, entered_at=entry[1], left_at=changed_at))
            entered[task_id] = (to_status, changed_at)
        return stays
