"""`ProjectManagers` — the people who run a project.

The holder (`project.user`): whose GitHub the repository was made on,
who may manage the project, who pays. A managed project may be run by
others, whom the product names (`ProjectPeople`). The repository stays
where it was made even if they change. Nothing here does the project's
work; that is `ProjectWorkers`."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.projects.project_people import ProjectPeople

if TYPE_CHECKING:
    from apps.users.models import CustomUser

    from apps.projects.models import Project

__all__ = ['ProjectManagers']


class ProjectManagers:
    @staticmethod
    def holder(project: 'Project') -> 'CustomUser':
        return project.user

    @classmethod
    def users(cls, project: 'Project') -> list['CustomUser']:
        """Who runs the project, each once. On a managed project, those
        the product names; the holder only stands in when it names
        nobody. Otherwise the holder."""
        managers = ProjectPeople.current().managers_of(project) if project.is_managed else []
        managers = managers or [cls.holder(project)]
        unique: dict[int, 'CustomUser'] = {}
        for user in managers:
            unique.setdefault(user.pk, user)
        return list(unique.values())

    @classmethod
    def is_manager(cls, project: 'Project', user) -> bool:
        user_id = getattr(user, 'pk', user)
        return any(u.pk == user_id for u in cls.users(project))
