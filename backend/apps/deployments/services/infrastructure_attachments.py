"""`InfrastructureAttachments` — attaching a workspace's infrastructure to one project as its own, or sharing it with
every project again."""

from __future__ import annotations

from typing import Any

from django.db import transaction

from apps.machines.models import Infrastructure

from apps.deployments.enums import EnvironmentKind
from apps.deployments.errors import DeployRefused
from apps.deployments.models import DeployTarget
from apps.deployments.services.deploy_setups import DeploySetups
from apps.deployments.services.deploy_targets import DeployTargets

__all__ = ['InfrastructureAttachments']


class InfrastructureAttachments:
    @staticmethod
    def attach(infrastructure: Infrastructure, project: Any | None) -> Infrastructure:
        """Only `project` deploys to it from now on; or, given none, every project of its workspace may. Refused while
        another project still deploys any of its environments there, since that project would lose it without being
        told. A project with nowhere to deploy yet takes it for every kind of environment."""
        if project is not None:
            if project.organization_id != infrastructure.organization_id:
                raise DeployRefused('That project is not one of this workspace\'s.')
            others = (
                DeployTarget.objects.filter(infrastructure=infrastructure).exclude(setup__project=project)
                .values_list('setup__project__name', flat=True)
            )
            if others:
                raise DeployRefused(f'{", ".join(sorted(set(others)))} still deploy to it. Point them somewhere else first.')
        with transaction.atomic():
            infrastructure.project = project
            infrastructure.save(update_fields=['project', 'updated_at'])
            if project is not None:
                setup = DeploySetups.of(project)
                for kind in EnvironmentKind.deployed():
                    if DeployTargets.infrastructure(setup, kind) is None:
                        DeployTargets.point(setup, kind, infrastructure)
        return infrastructure
