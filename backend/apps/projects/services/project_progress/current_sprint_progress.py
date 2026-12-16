"""`CurrentSprintProgress` — the running sprint, as Home reads it."""

from __future__ import annotations

from django.utils import timezone

__all__ = ['CurrentSprintProgress']


class CurrentSprintProgress:
    def __init__(self, sprint) -> None:
        self.sprint = sprint

    def read(self) -> dict:
        from apps.sprints.models import BOARD_STATUSES, TaskStatus

        sprint = self.sprint
        stats = sprint.task_stats()
        total = stats['total'] - stats['cancelled']
        done = stats['completed']
        today = timezone.localdate()
        return {
            'id': sprint.pk,
            'number': sprint.number,
            'name': sprint.name,
            'outcome': sprint.goal,
            'planned_start': sprint.start_date,
            'planned_end': sprint.end_date,
            'started_at': sprint.started_at,
            'days_left': max((sprint.end_date - today).days, 0),
            'is_overdue': today > sprint.end_date,
            'tasks_total': total,
            'tasks_done': done,
            'tasks_remaining': total - done,
            'tasks_in_progress': stats['in_progress'],
            # What Home lists: on the board and not done. Drafts are
            # set aside, so they count as remaining but are not listed.
            'open_tasks_count': sum(
                stats[status] for status in BOARD_STATUSES
                if status != TaskStatus.DONE
            ),
        }
