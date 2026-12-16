"""`ProjectTaskService` — what the work on one project looks like.

Every status with its count, what is still owed, what landed lately,
and what nobody has picked up. One `GROUP BY` for the breakdown and a
handful of counted filters beside it, because a board with four
thousand tickets should cost what a board with four does.

Statuses come from `TaskStatus` itself, including the ones nothing is
in: a breakdown that hides its empty lanes changes shape every time
the last ticket leaves one.
"""

from __future__ import annotations

from datetime import timedelta

from django.db.models import Count, Q
from django.utils import timezone

from apps.sprints.models.task import CLOSED_STATUSES, TaskStatus

__all__ = ['ProjectTaskService']


class ProjectTaskService:
    def tasks_for(self, *, project_id, days: int) -> dict:
        from apps.sprints.models import Task

        tasks = Task.objects.filter(sprint__project_id=project_id)
        since = timezone.now() - timedelta(days=days)

        counted = {
            row['status']: row['tasks']
            for row in tasks.values('status').annotate(tasks=Count('id'))
        }
        totals = tasks.aggregate(
            total=Count('id'),
            open=Count('id', filter=~Q(status__in=CLOSED_STATUSES)),
            done=Count('id', filter=Q(status=TaskStatus.DONE)),
            completed=Count(
                'id',
                filter=Q(
                    status=TaskStatus.DONE, completed_at__gte=since,
                ),
            ),
            unassigned=Count(
                'id',
                # Nobody at all: a ticket can be an agent's as well as
                # a person's, and one an agent is holding is not
                # unassigned.
                filter=Q(assignee_user__isnull=True)
                & Q(assignee_agent_slug='')
                & ~Q(status__in=CLOSED_STATUSES),
            ),
        )

        return {
            'days': days,
            'total': totals['total'],
            # Everything not done and not dropped. Counting only
            # `done` as finished reads a cancelled ticket as still
            # owed.
            'open': totals['open'],
            'done': totals['done'],
            'completed': totals['completed'],
            'unassigned_open': totals['unassigned'],
            'by_status': [
                {
                    'status': status,
                    'label': label,
                    'tasks': counted.get(status, 0),
                }
                for status, label in TaskStatus.choices
            ],
        }
