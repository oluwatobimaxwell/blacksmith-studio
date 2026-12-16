"""`UseServerChange` — feature environments deploying to the servers another environment of the project uses. Never a
production server's: putting a branch there is the developer's own choice, made in Infrastructures."""

from __future__ import annotations

from typing import Any

from apps.projects.models import Project

from apps.deployments.enums import EnvironmentKind, ProposalChangeKind
from apps.deployments.services.deploy_setups import DeploySetups
from apps.deployments.services.deploy_targets import DeployTargets
from apps.deployments.services.agent.server_scope import ServerScope
from apps.deployments.services.agent.proposals.changes.proposal_change import ProposalChange

__all__ = ['UseServerChange']

NEVER_PRODUCTION = "Those are production's servers. Feature environments are never put there by the agent: do it yourself in Infrastructures if you want it."


class UseServerChange(ProposalChange):
    kind = ProposalChangeKind.USE_SERVER

    def prepared(self, project: Project, branch: str, args: dict[str, Any]) -> dict[str, Any]:
        setup = DeploySetups.of(project)
        source = DeployTargets.named(setup, self.text(args, 'environment'))
        if source is None:
            raise self.refused('Give the environment whose servers to use, as `environment`.')
        infrastructure = self._usable(project, source)
        return {
            'kind': self.kind, 'from': str(source.pk), 'infrastructure': str(infrastructure.pk),
            'summary': f'Deploy feature environments to {infrastructure.name}, the servers {source.name} uses',
        }

    def make(self, project: Project, user: Any, change: dict[str, Any]) -> tuple[str, Any]:
        setup = DeploySetups.of(project)
        source = DeployTargets.find(setup, change['from'])
        if source is None:
            raise self.refused('That environment is gone.')
        infrastructure = self._usable(project, source)
        if str(infrastructure.pk) != change['infrastructure']:
            raise self.refused(f'{source.name} has moved to other servers since this was proposed. Ask again.')
        DeployTargets.point(setup, EnvironmentKind.FEATURE, infrastructure)
        return f'Feature environments now deploy to {infrastructure.name}.', None

    def _usable(self, project: Project, source):
        """Its servers, checked now: this project's to use, and none of production's."""
        if source.kind == EnvironmentKind.PRODUCTION:
            raise self.refused(NEVER_PRODUCTION)
        infrastructure = source.infrastructure
        scope = ServerScope(project)
        if infrastructure is None:
            raise self.refused(f'{source.name} deploys nowhere yet, so it has no servers to share.')
        if not scope.owns(infrastructure):
            raise self.refused("Those servers are not this project's to use.")
        production = DeploySetups.target(DeploySetups.of(project), EnvironmentKind.PRODUCTION)
        production_nodes = {node.pk for node in production.nodes.all()} if production is not None else set()
        if production is not None and (production.pk == infrastructure.pk or production_nodes & {node.pk for node in infrastructure.nodes.all()}):
            raise self.refused(NEVER_PRODUCTION)
        return infrastructure
