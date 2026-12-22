"""`AppTicketStatus` — a ticket's status as an app reads, lists and sets it, the same way on all three."""

from __future__ import annotations

from apps.sprints.models import Task, TaskStatus
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.flow.flow_mode import FlowMode
from apps.studio_apps.utils.app_ticket_status import AS_SPRINT_STATUS

__all__ = ['AppTicketStatus']


class AppTicketStatus:
    """Apps know only the sprint statuses. A Flow ticket reads as the one nearest its stage, a list asked for one
    holds the Flow tickets that read as it, and setting one moves a Flow ticket to the stage it names."""

    #: Where a Flow ticket goes when an app sets the sprint status. To do is not here: it could be any stage before
    #: Build, so an app cannot send a ticket back there.
    ON_FLOW: dict[str, str] = {
        TaskStatus.IN_PROGRESS: TaskStatus.BUILD,
        TaskStatus.IN_REVIEW: TaskStatus.TEST,
    }

    @staticmethod
    def read(status: str) -> str:
        return AS_SPRINT_STATUS.get(status, status)

    @staticmethod
    def matching(status: str) -> list[str]:
        """Every status that reads as `status`."""
        return [status, *(real for real, shown in AS_SPRINT_STATUS.items() if shown == status)]

    @classmethod
    def target(cls, task: Task, status: str) -> str | None:
        """The status to move `task` to when an app sets `status`, or None when it already reads as that."""
        if cls.read(task.status) == status:
            return None
        if not FlowMode.applies(task.sprint.project):
            return status
        if status == TaskStatus.TODO:
            raise TaskMutationError('A Flow ticket goes back before Build on its board, not from an app.')
        return cls.ON_FLOW.get(status, status)
