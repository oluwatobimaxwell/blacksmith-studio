"""`PullIntoBuild` — Build filled from the top of Specs, each ticket moved as its owner would move it. Build's own
`StartTeammate` then starts its teammate in the chat it was planned in."""

from __future__ import annotations

from django.db.models import Q

from apps.sprints.flow.services.flow_entry import FlowEntry
from apps.sprints.flow.services.pulls.base_pull import BasePull
from apps.sprints.models import FlowSettings, Task, TaskStatus
from apps.sprints.services.actor import ActorContext


class PullIntoBuild(BasePull):
    """Takes a ticket Build would take but for room: an approved spec, an owner still on the project, no unfinished
    dependency, not blocked, and an owner with room for more unless it is urgent."""

    source = TaskStatus.SPECS
    switched_on = Q(auto_pull=True)

    def applies(self, settings: FlowSettings) -> bool:
        return settings.auto_pull

    def ready(self, task: Task) -> bool:
        from apps.sprints.flow.lifecycle.stages.on_build.rules.owner_has_share import OwnerHasShare

        return FlowEntry.ready(task, TaskStatus.BUILD) and OwnerHasShare.lets_in(task, task.status, TaskStatus.BUILD)

    def take(self, task: Task) -> None:
        """Refused, as the pull passes it over, when the teammate's turn could not be sent (no repository, or no credit
        for its owner): moved anyway, the refusal would send it back to Specs, and the next pull take it again."""
        # Lazy: the task services load Flow's.
        from apps.sprints.services.chats.project_session_service import ProjectSessionService
        from apps.sprints.services.tasks.task_service import TaskService

        ProjectSessionService.require_sendable(task.sprint.project, task.assignee_user)
        TaskService().set_task_status(actor=ActorContext(user=task.assignee_user), task=task, status=TaskStatus.BUILD)
