from __future__ import annotations

from django.conf import settings
from django.db.models import Q

from apps.projects.models import DeliveryMode, Project
from apps.sprints.models import TaskStatus


class FlowMode:
    """Whether a project runs as Flow: set to it, on an instance with Flow switched on."""

    @staticmethod
    def applies(project: Project) -> bool:
        return settings.FLOW_ENABLED and project.delivery_mode == DeliveryMode.FLOW

    @staticmethod
    def projects(prefix: str = '') -> Q:
        """The projects, through `prefix`, that run as Flow: none with Flow switched off."""
        if not settings.FLOW_ENABLED:
            return Q(pk__in=[])
        return Q(**{f'{prefix}delivery_mode': DeliveryMode.FLOW})

    @classmethod
    def require(cls, project: Project) -> None:
        from apps.sprints.services.exceptions import TaskMutationError

        if not cls.applies(project):
            raise TaskMutationError('This project does not run on Flow.')

    @classmethod
    def first_status(cls, project: Project) -> str:
        """Where a new or restored ticket starts: the backlog on Flow, To do on sprints."""
        return TaskStatus.BACKLOG if cls.applies(project) else TaskStatus.TODO
