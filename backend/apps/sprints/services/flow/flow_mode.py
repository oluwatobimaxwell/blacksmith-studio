from __future__ import annotations

from django.conf import settings

from apps.projects.models import DeliveryMode, Project
from apps.sprints.models import TaskStatus


class FlowMode:
    """Whether a project runs as Flow: set to it, on an instance with Flow switched on."""

    @staticmethod
    def applies(project: Project) -> bool:
        return settings.FLOW_ENABLED and project.delivery_mode == DeliveryMode.FLOW

    @classmethod
    def first_status(cls, project: Project) -> str:
        """Where a new or restored ticket starts: the backlog on Flow, To do on sprints."""
        return TaskStatus.BACKLOG if cls.applies(project) else TaskStatus.TODO
