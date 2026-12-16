"""`PlanTasks` — a sprint's tasks made to match the plan's list."""

from __future__ import annotations

from django.utils import timezone

from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.exceptions import SprintStudioError
from apps.sprints.services.tasks.task_service import TaskDraftSpec, TaskService
from apps.sprints.services.sprint_studio.planned_task import PlannedTask

__all__ = ['PlanTasks']


class PlanTasks:
    """A task on a draft stays a draft, off every board, until the sprint is
    committed, and leaving one out deletes it, as it was never work. On a
    committed sprint a new task is ordinary work in To do, and only one
    nobody has started can be left out. The list's order is the board's.
    Work is handed only to someone on the project's roster."""

    def __init__(self, tasks: TaskService | None = None) -> None:
        self._tasks = tasks or TaskService()

    def sync(self, *, actor: ActorContext, sprint: Sprint, planned: list[PlannedTask]) -> dict[str, Task]:
        """Every planned task's row, by its key."""
        existing = {str(task.pk): task for task in sprint.tasks.all()}
        kept = {item.id for item in planned if item.id}
        if kept - existing.keys():
            raise SprintStudioError('A task in the plan is no longer on this sprint. Reload the page and try again.')
        self.require_on_roster(sprint, planned)
        for task_id in existing.keys() - kept:
            self._remove(actor=actor, sprint=sprint, task=existing[task_id])
        rows = {item.key: self.write(actor=actor, sprint=sprint, item=item, existing=existing) for item in planned}
        self._order(list(rows.values()))
        return rows

    def write(self, *, actor: ActorContext, sprint: Sprint, item: PlannedTask, existing: dict[str, Task]) -> Task:
        """One task as planned: `existing` holds the row it rewrites, by id, when it has one."""
        title = item.title.strip()
        if not title:
            raise SprintStudioError('Every task needs a title.')
        description = item.description.strip()
        if item.id:
            task = self._tasks.update_task(
                actor=actor, task=existing[item.id], title=title, description=description, priority=item.priority,
                domain=item.domain,
            )
            return self._assign(actor=actor, task=task, user_id=item.assignee_user_id)
        if sprint.status == SprintStatus.DRAFT:
            [task] = self._tasks.bulk_create_drafts(
                actor=actor, sprint=sprint,
                specs=[TaskDraftSpec(
                    title=title, short_description=description, priority=item.priority,
                    assignee_user_id=item.assignee_user_id, domain=item.domain,
                )],
            )
            return task
        return self._tasks.create_task(
            actor=actor, sprint=sprint, title=title, description=description, priority=item.priority,
            assignee_user_id=item.assignee_user_id, domain=item.domain,
        )

    def _assign(self, *, actor: ActorContext, task: Task, user_id: int | None) -> Task:
        """A new owner when it changed. The teammate working it, if any, stays on it."""
        if task.assignee_user_id == user_id:
            return task
        return self._tasks.assign_task(actor=actor, task=task, user_id=user_id, agent_slug=task.assignee_agent_slug)

    @staticmethod
    def require_on_roster(sprint: Sprint, planned: list[PlannedTask]) -> None:
        from apps.projects.services.project_membership_service import ProjectMembershipService

        wanted = [item.assignee_user_id for item in planned if item.assignee_user_id is not None]
        if ProjectMembershipService.off_roster(project_id=sprint.project_id, user_ids=wanted):
            raise SprintStudioError('A task is assigned to someone who is not on this project. Pick someone else.')

    def _remove(self, *, actor: ActorContext, sprint: Sprint, task: Task) -> None:
        if sprint.status != SprintStatus.DRAFT and task.status != TaskStatus.TODO:
            raise SprintStudioError(f'"{task.title}" has been started, so it has to stay on the sprint.')
        self._tasks.delete_task(actor=actor, task=task)

    @staticmethod
    def _order(tasks: list[Task]) -> None:
        now = timezone.now()
        for position, task in enumerate(tasks, start=1):
            task.order, task.updated_at = position * TaskService.ORDER_STEP, now
        Task.objects.bulk_update(tasks, ['order', 'updated_at'])
