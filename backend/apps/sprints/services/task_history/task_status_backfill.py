"""`TaskStatusBackfill`: the status history of tickets written before it was kept, from the events that prove it.

Takes the model classes so a migration can pass its historical ones. A ticket's creation is
written only when an event shows its first status: `task_created` (always `todo`), or a batch
event naming the ticket inside the same project. Drafts promoted on commit left no per-ticket
trace, so that move stays unknown.
"""

from __future__ import annotations

from apps.sprints.models import SprintEventAction, TaskStatus
from apps.sprints.utils.batch_task_ids import batch_task_ids


class TaskStatusBackfill:
    MOVES = {
        SprintEventAction.TASK_STATUS_CHANGED: ('from', 'to'),
        SprintEventAction.TASK_RESTORED: ('from_status', 'to_status'),
    }
    BIRTHS = {
        SprintEventAction.TASK_CREATED: TaskStatus.TODO,
        SprintEventAction.TASKS_CREATED: TaskStatus.TODO,
        SprintEventAction.TASKS_DRAFTED: TaskStatus.DRAFT,
    }
    BATCH_SIZE = 500

    def __init__(self, *, events, tasks, changes) -> None:
        self._events = events
        self._tasks = tasks
        self._changes = changes

    def run(self) -> int:
        rows = [*self._births(), *self._moves()]
        self._changes.objects.bulk_create(rows, batch_size=self.BATCH_SIZE)
        return len(rows)

    def _births(self) -> list:
        born: dict[str, tuple[str, object]] = {}
        events = self._events.objects.filter(action__in=self.BIRTHS).values_list(
            'action',
            'task_id',
            'payload',
            'sprint__project_id',
        )
        for action, task_id, payload, project_id in events.iterator(chunk_size=self.BATCH_SIZE):
            ids = [str(task_id)] if action == SprintEventAction.TASK_CREATED and task_id else batch_task_ids(payload)
            for task_id in ids:
                born.setdefault(task_id, (self.BIRTHS[action], project_id))
        tasks = self._tasks.objects.filter(pk__in=list(born)).values_list('id', 'created_at', 'sprint__project_id')
        return [
            self._changes(task_id=task_id, to_status=born[str(task_id)][0], changed_at=created_at)
            for task_id, created_at, project_id in tasks.iterator(chunk_size=self.BATCH_SIZE)
            if born[str(task_id)][1] == project_id
        ]

    def _moves(self) -> list:
        events = self._events.objects.filter(action__in=self.MOVES, task__isnull=False).values_list(
            'task_id',
            'action',
            'payload',
            'created_at',
        )
        rows = []
        for task_id, action, payload, created_at in events.iterator(chunk_size=self.BATCH_SIZE):
            from_key, to_key = self.MOVES[action]
            from_status, to_status = (payload or {}).get(from_key), (payload or {}).get(to_key)
            if from_status in TaskStatus.values and to_status in TaskStatus.values:
                rows.append(
                    self._changes(task_id=task_id, from_status=from_status, to_status=to_status, changed_at=created_at)
                )
        return rows
