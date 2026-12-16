"""`TaskOwnership` — who decides about the work on a ticket."""

from __future__ import annotations

from typing import TYPE_CHECKING

from rest_framework.exceptions import PermissionDenied

from apps.projects.access import ProjectAccess

if TYPE_CHECKING:
    from apps.users.models import CustomUser

    from apps.sprints.models import ProjectSession, Task

__all__ = ['TaskOwnership']


class TaskOwnership:
    """Chatting with the teammate, which starts paid work, stopping it, and
    opening its pull request are the ticket owner's calls, or a project
    manager's. Every member can see the work."""

    REFUSAL = "Only the ticket's owner or someone who manages the project can do that."

    @staticmethod
    def may_decide(user: 'CustomUser', task: 'Task | ProjectSession') -> bool:
        """A ticket's owner or a project session's person, or whoever manages the project."""
        from apps.sprints.utils.subject_ids import owner_id_of, project_of

        owner = owner_id_of(task)
        if owner is not None and owner == user.pk:
            return True
        return ProjectAccess.can_manage_project(user, project_of(task))

    @classmethod
    def require(cls, user: 'CustomUser', task: 'Task | ProjectSession') -> None:
        if not cls.may_decide(user, task):
            raise PermissionDenied(cls.REFUSAL)
