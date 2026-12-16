"""`BranchOwnership` — who decides about a branch's feature environment."""

from __future__ import annotations

from typing import TYPE_CHECKING

from rest_framework.exceptions import PermissionDenied

from apps.projects.access import ProjectAccess

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.users.models import CustomUser

__all__ = ['BranchOwnership']


class BranchOwnership:
    """A branch is its work's: the owner of a ticket on it or the person of a project session on it decides, as for the
    work itself; whoever manages the project decides for any branch. Every member can see it."""

    REFUSAL = "Only the owner of this branch's work or someone who manages the project can do that."

    @staticmethod
    def may_decide(user: 'CustomUser', project: 'Project', branch: str) -> bool:
        from apps.sprints.models import ProjectSession, Task

        if ProjectAccess.can_manage_project(user, project):
            return True
        if not branch:
            return False
        return (
            Task.objects.filter(sprint__project=project, github_branch=branch, assignee_user=user).exists()
            or ProjectSession.objects.filter(project=project, branch=branch, user=user, deleted_at__isnull=True).exists()
        )

    @classmethod
    def require(cls, user: 'CustomUser', project: 'Project', branch: str) -> None:
        if not cls.may_decide(user, project, branch):
            raise PermissionDenied(cls.REFUSAL)
