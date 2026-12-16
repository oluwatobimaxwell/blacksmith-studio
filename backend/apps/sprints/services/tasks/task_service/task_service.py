"""Task lifecycle facade — same shape as `SprintService`.

Every mutation takes an `ActorContext`, runs inside
`@transaction.atomic`, and appends a `SprintEvent` row. The rules:

  - `set_task_status` requires the sprint to be `active` unless
    `force=True` (used by carry-over and admin paths). Any engineer
    can move any task — the audit log captures who did it; that's
    the accountability layer, not access control.
  - `delete_task` only permitted while the task is still `todo` or
    `draft`. Anything past that has work attached to it; archive
    the parent sprint instead.
  - `order` is sparse (`(max + 1) * 1000`) so drag-and-drop
    reorders don't need to renumber siblings.
  - `bulk_create_drafts` is the batched entry point used by the AI
    planning tool. It creates N tasks in `draft` status in a single
    transaction and emits ONE `tasks_drafted` event so the FE
    renders all skeletons in one render pass. Each draft is later
    enriched out-of-band by a Celery worker, which calls back into
    retries).
"""

from __future__ import annotations

from apps.sprints.services.tasks.task_service.task_assignment import TaskAssignment
from apps.sprints.services.tasks.task_service.task_creation import TaskCreation
from apps.sprints.services.tasks.task_service.task_lifecycle import TaskLifecycle
from apps.sprints.services.tasks.task_service.task_notifications import TaskNotifications
from apps.sprints.services.tasks.task_service.task_rules import TaskRules
from apps.sprints.services.tasks.task_service.task_status_changes import TaskStatusChanges
from apps.sprints.services.tasks.task_service.task_updates import TaskUpdates

__all__ = ['TaskService']


class TaskService(
    TaskRules, TaskCreation, TaskUpdates, TaskAssignment, TaskStatusChanges, TaskLifecycle, TaskNotifications,
):
    """Every write to a ticket, one concern per mixin: see each for its rules."""
