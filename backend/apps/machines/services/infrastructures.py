"""`Infrastructures` — a workspace's infrastructures: which a project may deploy to, the node that runs its deploys,
how it deploys, and renaming one."""

from __future__ import annotations

from typing import Any

from django.db.models import Prefetch, Q

from apps.machines.enums import DeployMode, MachineState, NodeRole
from apps.machines.models import Infrastructure, Machine

__all__ = ['Infrastructures']


class Infrastructures:
    @staticmethod
    def of_workspace(organization_id: Any):
        """Every one of the workspace's, oldest first, each with its nodes."""
        return (
            Infrastructure.objects.filter(organization_id=organization_id)
            .select_related('project')
            .prefetch_related(Prefetch('nodes', queryset=Machine.objects.order_by('created_at')))
        )

    @classmethod
    def listed(cls, organization_id: Any):
        """Every one of the workspace's, with the projects' kinds of environment that deploy to each."""
        return cls.of_workspace(organization_id).prefetch_related('targets__setup__project')

    @classmethod
    def allowed(cls, project: Any):
        """Those a project may deploy to: its own, and those its workspace shares, never another project's own; an
        empty one too, waiting for its first server."""
        return (
            cls.of_workspace(project.organization_id)
            .filter(Q(project__isnull=True) | Q(project=project))
            .order_by('name')
        )

    @classmethod
    def usable(cls, project: Any):
        """Those it may deploy to with a server that has joined."""
        return cls.allowed(project).filter(nodes__state__in=[MachineState.ONLINE, MachineState.OFFLINE]).distinct()

    @staticmethod
    def node(infrastructure: Infrastructure | None) -> Machine | None:
        """The node its deploys run on, its main: its first manager until it is handed over, its only node while it has
        one."""
        if infrastructure is None:
            return None
        nodes = sorted(infrastructure.nodes.all(), key=lambda node: node.created_at)
        main = next((node for node in nodes if node.pk == infrastructure.main_id), None)
        return main or next((node for node in nodes if node.role == NodeRole.MANAGER), None)

    @staticmethod
    def mode(infrastructure: Infrastructure | None) -> str:
        """How it deploys: with Compose on its one node, or as a Swarm stack once more than one has joined."""
        if infrastructure is None:
            return DeployMode.COMPOSE
        joined = [node for node in infrastructure.nodes.all() if node.state != MachineState.WAITING]
        return DeployMode.SWARM if len(joined) > 1 else DeployMode.COMPOSE

    @staticmethod
    def moving(infrastructure: Infrastructure) -> str:
        """What is moving between its servers now, in a sentence: its main server being handed over, or a service with
        its data. Nothing when nothing is."""
        if infrastructure.handing_to_id:
            return f'{infrastructure.name} is moving to another main server. Wait until it is done.'
        if infrastructure.nodes.filter(placements__moving_to__isnull=False).exists():
            return f'A service is being moved to another server of {infrastructure.name}. Wait until it is done.'
        return ''

    @classmethod
    def busy(cls, infrastructure: Infrastructure) -> str:
        """`moving`, or a deploy running on it: nothing is moved while either is under way."""
        from apps.deployments.enums import DeploymentState

        if infrastructure.nodes.filter(deployments__state=DeploymentState.RUNNING).exists():
            return f'Something is deploying to {infrastructure.name}. Wait until it ends.'
        return cls.moving(infrastructure)

    @staticmethod
    def create(organization: Any, *, name: str, user: Any, project: Any = None) -> Infrastructure:
        """Empty, waiting for its first server: the workspace's, or `project`'s own."""
        return Infrastructure.objects.create(organization=organization, project=project, name=name.strip(), created_by=user)

    @staticmethod
    def rename(infrastructure: Infrastructure, name: str) -> Infrastructure:
        infrastructure.name = name.strip()
        infrastructure.save(update_fields=['name', 'updated_at'])
        return infrastructure
