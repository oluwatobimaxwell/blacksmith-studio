"""`ProjectConnectors` — which of its workspace's connectors a project uses."""

from __future__ import annotations

from typing import Any

from apps.connectors.exceptions import ConnectorRefused
from apps.connectors.models import Connector, ProjectConnector

__all__ = ['ProjectConnectors']


class ProjectConnectors:
    @staticmethod
    def of(project: Any) -> list[Connector]:
        """Every connector in the project's workspace, each with `is_on_for_project`."""
        from django.db.models import Exists, OuterRef

        on = ProjectConnector.objects.filter(project=project, connector=OuterRef('pk'), is_enabled=True)
        return list(Connector.objects.filter(organization_id=project.organization_id).annotate(is_on_for_project=Exists(on)))

    @staticmethod
    def set_enabled(project: Any, connector: Connector, enabled: bool) -> None:
        if connector.organization_id != project.organization_id:
            raise ConnectorRefused("That connector is not in this project's workspace.")
        ProjectConnector.objects.update_or_create(project=project, connector=connector, defaults={'is_enabled': enabled})

    @staticmethod
    def usable(project: Any):
        """What the project's agents may call: on for the project and not switched off for the workspace."""
        return Connector.objects.filter(
            organization_id=project.organization_id, is_enabled=True,
            project_links__project=project, project_links__is_enabled=True,
        )

    @classmethod
    def usable_by_slug(cls, project: Any, slug: str) -> Connector | None:
        return cls.usable(project).filter(slug=slug).first()
