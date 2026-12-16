"""`ProjectWorkers` — the people doing a project's work.

Usually that includes the owner. On a managed project (a work trial's,
owned by a manager) it does not: the owner holds the project, and the
work is the members'. Anything that means "the person doing the work"
asks here rather than reading `project.user`, which means the holder:
whose GitHub, who may manage it, who pays. Who runs the project is
`ProjectManagers`."""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.users.models import CustomUser

    from apps.projects.models import Project

__all__ = ['ProjectWorkers']


class ProjectWorkers:
    @staticmethod
    def memberships(project: 'Project'):
        from apps.projects.models import ProjectMembership

        active = ProjectMembership.objects.active().filter(project=project)
        if project.is_managed:
            active = active.exclude(user_id=project.user_id)
        return active

    @classmethod
    def users(cls, project: 'Project') -> list['CustomUser']:
        return [m.user for m in cls.memberships(project).select_related('user').order_by('created_at')]

    @classmethod
    def primary(cls, project: 'Project') -> 'CustomUser | None':
        """The one person whose time and work the project follows: its
        owner, or on a managed project the first member to join. None on
        a managed project nobody has joined yet."""
        if not project.is_managed:
            return project.user
        first = cls.memberships(project).select_related('user').order_by('created_at').first()
        return first.user if first else None

    @classmethod
    def primary_or_manager(cls, project: 'Project') -> 'CustomUser':
        """`primary`, or before anyone has joined a managed project, its
        holding manager: for the jobs that must run as somebody."""
        from apps.projects.services.project_managers import ProjectManagers

        return cls.primary(project) or ProjectManagers.holder(project)

    @classmethod
    def is_worker(cls, project: 'Project', user) -> bool:
        user_id = getattr(user, 'pk', user)
        return cls.memberships(project).filter(user_id=user_id).exists()
