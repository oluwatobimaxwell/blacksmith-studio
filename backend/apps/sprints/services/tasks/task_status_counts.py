"""How many tickets in a set sit in each status: one aggregate query, or one annotation per sprint."""

from __future__ import annotations

from django.db.models import Count, Q, QuerySet

from apps.sprints.models.task import Task, TaskStatus


class TaskStatusCounts:
    """`total`, then one key per status, `completed` for done: the keys of `Sprint.task_stats`."""

    STATUS_KEYS: dict[str, str] = {
        **{status: status for status in TaskStatus.values if status != TaskStatus.DONE},
        'completed': TaskStatus.DONE,
    }
    KEYS: tuple[str, ...] = ('total', *STATUS_KEYS)

    def of(self, tasks: QuerySet[Task]) -> dict[str, int]:
        return tasks.aggregate(**self.counts())

    @classmethod
    def counts(cls, through: str = '') -> dict[str, Count]:
        """One `Count` per key, over tasks reached through `through` (`'tasks'` from a sprint)."""
        field = through or 'id'
        prefix = f'{through}__' if through else ''
        return {
            'total': Count(field),
            **{key: Count(field, filter=Q(**{f'{prefix}status': status})) for key, status in cls.STATUS_KEYS.items()},
        }
