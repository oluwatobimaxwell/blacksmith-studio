from __future__ import annotations

from django.db import transaction
from django.db.models import Max, Q

from apps.sprints.models import Sprint, SprintEventAction, Task, TaskStatus
from apps.sprints.models.task_dependency import TaskDependency
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.audit import record_event
from apps.sprints.services.exceptions import SprintTransitionError
from apps.sprints.services.tasks.task_service import TaskService

__all__ = ['TaskMove']


class TaskMove:
    """Tickets onto another sprint of their project: the one way a
    ticket changes sprint, whether a person moves it, an agent carries
    it over, or a retro carries the unfinished work forward.

    A ticket keeps its code, status and people, so its branch, pull
    request and links still find it; it goes to the end of the sprint it
    joins. A dependency only holds within a sprint, so one between a
    moved ticket and one left behind is dropped. Each move is recorded
    on the sprint it left, with the one it joined, so both boards
    refresh."""

    @transaction.atomic
    def move(self, *, actor: ActorContext, tasks: list[Task], target: Sprint) -> list[Task]:
        """The tickets moved, in the order given; any already on `target` is left alone."""
        from apps.sprints.services.work_fence import WorkFence

        WorkFence.hold(target.project_id)
        self._require_open(target)
        moving = [task for task in tasks if task.sprint_id != target.pk]
        for task in moving:
            self._require_movable(task, target)
        self._drop_dependencies_across(moving)
        order = self._last_order(target)
        for task in moving:
            source = task.sprint
            order += TaskService.ORDER_STEP
            task.sprint = target
            task.order = order
            task.save(update_fields=['sprint', 'order', 'updated_at'])
            record_event(
                sprint=source,
                task=task,
                action=SprintEventAction.TASK_CARRIED_OVER,
                actor=actor,
                payload={
                    'task_id': str(task.pk),
                    'from_sprint_id': str(source.pk),
                    'to_sprint_id': str(target.pk),
                    'to_sprint_name': target.name,
                },
            )
        return moving

    @staticmethod
    def _require_open(target: Sprint) -> None:
        if not target.takes_new_tasks:
            raise SprintTransitionError(
                'A ticket can only move to the backlog, or a sprint that is running or still to come.'
            )

    @staticmethod
    def _require_movable(task: Task, target: Sprint) -> None:
        if task.sprint.project_id != target.project_id:
            raise SprintTransitionError(f'{task.code or task.title} is on another project.')
        if task.status == TaskStatus.DONE:
            raise SprintTransitionError(f'{task.code or task.title} is done, so it stays on the sprint it shipped in.')

    @staticmethod
    def _drop_dependencies_across(moving: list[Task]) -> None:
        ids = [task.pk for task in moving]
        TaskDependency.objects.filter(
            (Q(task_id__in=ids) & ~Q(depends_on_id__in=ids)) | (Q(depends_on_id__in=ids) & ~Q(task_id__in=ids)),
        ).delete()

    @staticmethod
    def _last_order(target: Sprint) -> int:
        return Task.objects.filter(sprint=target).aggregate(last=Max('order'))['last'] or 0
