"""`PullIntoPlan` — an automatic Plan filled from the top of Backlog, each ticket moved as its owner would move it."""

from __future__ import annotations

from django.db.models import Q, QuerySet

from apps.projects.models import Project
from apps.sprints.flow.services.flow_entry import FlowEntry
from apps.sprints.flow.services.pulls.base_pull import BasePull
from apps.sprints.models import FlowSettings, Task, TaskStatus
from apps.sprints.services.actor import ActorContext


class PullIntoPlan(BasePull):
    """Takes a ticket with a person to answer for it: its assignee, still on the project, who is asked whatever its
    agents cannot settle. A ticket nobody is assigned stays in Backlog."""

    source = TaskStatus.BACKLOG
    switched_on = Q(automatic_stages__contains=[TaskStatus.PLAN.value])

    def applies(self, settings: FlowSettings) -> bool:
        return settings.is_automatic(TaskStatus.PLAN)

    def queue(self, project: Project) -> QuerySet[Task]:
        return super().queue(project).filter(assignee_user__isnull=False)

    def ready(self, task: Task) -> bool:
        from apps.sprints.flow.lifecycle.stages.on_build.rules.owner_on_project import OwnerOnProject

        return OwnerOnProject.reaches(task) and FlowEntry.ready(task, TaskStatus.PLAN)

    def take(self, task: Task) -> None:
        # Lazy: the task services load Flow's.
        from apps.sprints.services.tasks.task_service import TaskService

        TaskService().set_task_status(actor=ActorContext(user=task.assignee_user), task=task, status=TaskStatus.PLAN)
