"""`PullIntoBuild` — Build filled from the top of Specs, each ticket handed to a new chat of its owner's, as a person's
pull does, and its teammate started on it."""

from __future__ import annotations

from django.db.models import Q

from apps.sprints.flow.services.flow_entry import FlowEntry
from apps.sprints.flow.services.pulls.base_pull import BasePull
from apps.sprints.models import FlowSettings, Task, TaskStatus
from apps.sprints.utils.enums.project_session_kind import ProjectSessionKind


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
        # Lazy: the chat services load Flow's.
        from apps.sprints.services.chats.task_to_chat import TaskToChat

        TaskToChat().hand_over(user=task.assignee_user, task=task, kind=ProjectSessionKind.AGENT, unattended=True)
