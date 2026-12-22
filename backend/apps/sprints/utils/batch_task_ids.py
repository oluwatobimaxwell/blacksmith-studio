from __future__ import annotations


def batch_task_ids(payload: dict | None) -> list[str]:
    """The ids of the tickets a batch event (`tasks_created`, `tasks_drafted`) wrote."""
    return [str(task['id']) for task in (payload or {}).get('tasks') or [] if task.get('id')]
