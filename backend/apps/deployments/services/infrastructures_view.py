"""`InfrastructuresView` — a chat message sent from an environment's page in Infrastructures."""

from __future__ import annotations

from typing import Any

from apps.machines.models import Machine
from apps.sprints.services.page_views import PageView

from apps.deployments.enums import EnvironmentPage
from apps.deployments.models import DeployTarget
from apps.deployments.serializers.infrastructures_view import InfrastructuresViewSerializer
from apps.deployments.services.deploy_targets import DeployTargets

__all__ = ['InfrastructuresView']


class InfrastructuresView(PageView):
    kind = 'infrastructures'
    serializer = InfrastructuresViewSerializer

    def note(self, project: Any, view: dict[str, Any]) -> str:
        target = DeployTarget.objects.filter(setup__project=project, pk=view.get('environment')).first()
        if target is None:
            return ''
        return f'Sent from Infrastructures, {self._where(target, view)}. {target.name} is {DeployTargets.describe(target)}.'

    def environment(self, view: dict[str, Any]) -> str:
        return str(view.get('environment') or '')

    @staticmethod
    def _where(target: DeployTarget, view: dict[str, Any]) -> str:
        server = Machine.objects.filter(pk=view['server'], infrastructure_id=target.infrastructure_id).only('name').first() if view.get('server') else None
        if server is not None:
            return f'on the page of the server {server.name}, one {target.name} deploys to'
        page = view.get('page')
        return f"on {target.name}'s {EnvironmentPage(page).label} page" if page in EnvironmentPage.values else f'looking at {target.name}'
