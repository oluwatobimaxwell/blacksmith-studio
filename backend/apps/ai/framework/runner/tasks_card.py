"""`TasksCard` — the tickets a sprint tool made or changed, as its card lists them."""

from __future__ import annotations

from typing import Any, ClassVar

__all__ = ['TasksCard']


class TasksCard:
    #: A draft is at most thirty tickets.
    MAX_TASKS: ClassVar[int] = 30

    def __call__(self, result: dict[str, Any]) -> dict[str, Any]:
        tasks = result.get('tasks') or ([result['task']] if result.get('task') else [])
        return {'tasks': [
            {
                'id': task.get('id'), 'sprint_id': task.get('sprint_id'),
                'code': task.get('code'), 'title': task.get('title'),
            }
            for task in tasks[:self.MAX_TASKS]
        ]}
