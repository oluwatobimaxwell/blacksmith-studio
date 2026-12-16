"""`ProjectSprintService` — the project's sprints, counted and listed.

How many there have been, what state they are in, and the one that is
running: its dates, and how much of its board is finished. The sprint
a project is in the middle of is the only one an admin can still do
anything about, so it comes back whole rather than as another count.

`listed` is the same sprints as rows, each carrying its board — the
counts belong to the sprint, and a list that made the caller count
its own tasks would be a list that is wrong by a page.
"""

from __future__ import annotations

from django.db.models import Count, Q

from apps.sprints.models.sprint import SprintStatus
from apps.sprints.models.task import CLOSED_STATUSES, TaskStatus

__all__ = ['ProjectSprintService']


class ProjectSprintService:
    def listed(self, *, project_id):
        """Every sprint on the project, newest first, with its board
        counted beside it."""
        from apps.sprints.models import Sprint

        return self._with_board(
            Sprint.objects.filter(project_id=project_id).committed(),
        ).order_by('-start_date', '-number')

    def sprints_for(self, *, project_id) -> dict:
        from apps.sprints.models import Sprint

        sprints = Sprint.objects.filter(project_id=project_id).committed()
        counted = {
            row['status']: row['sprints']
            for row in sprints.values('status').annotate(sprints=Count('id'))
        }

        return {
            'total': sprints.count(),
            'by_status': [
                {
                    'status': status,
                    'label': label,
                    'sprints': counted.get(status, 0),
                }
                for status, label in SprintStatus.choices
                if status != SprintStatus.DRAFT
            ],
            'current': self._current(sprints),
        }

    @staticmethod
    def _with_board(sprints):
        """Each sprint's tasks, counted in the same query as its row.

        `tasks` is the sprint's own related name, so the annotations
        carry `_count` and whoever reads them does the renaming."""
        return sprints.annotate(
            task_count=Count('tasks'),
            done_count=Count(
                'tasks', filter=Q(tasks__status=TaskStatus.DONE),
            ),
            open_count=Count(
                'tasks', filter=~Q(tasks__status__in=CLOSED_STATUSES),
            ),
        )

    @classmethod
    def _current(cls, sprints) -> dict | None:
        """The sprint that is running, with its board counted in the
        same query as its row."""
        sprint = (
            cls._with_board(sprints.filter(status=SprintStatus.ACTIVE))
            .order_by('-number')
            .first()
        )
        if sprint is None:
            return None

        return {
            'id': str(sprint.id),
            'number': sprint.number,
            'name': sprint.name,
            'code': sprint.code,
            'goal': sprint.goal,
            'start_date': sprint.start_date,
            'end_date': sprint.end_date,
            'tasks': sprint.task_count,
            'tasks_done': sprint.done_count,
            'tasks_open': sprint.open_count,
        }
