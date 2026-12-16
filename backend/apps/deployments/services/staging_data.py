"""`StagingData` — where a branch's first data comes from: the staging environment being served, when it is served from
the server the branch deploys to, alone or as the manager of their infrastructure's swarm."""

from __future__ import annotations

from apps.machines.models import Machine
from apps.machines.services import AgentVersion
from apps.projects.models import Project

from apps.deployments.errors import DeployRefused
from apps.deployments.services.deployments import Deployments
from apps.deployments.services.environments import Environments

__all__ = ['StagingData']


class StagingData:
    @staticmethod
    def source(project: Project, machine: Machine) -> str:
        """Staging's label, which the runner copies the volumes of; refused in a sentence when it cannot."""
        staging = Environments.staging(project)
        served = Deployments.served(staging)
        if served is None:
            raise DeployRefused(
                "Staging has not gone live yet, so it has no data to copy. Deploy staging first, then this branch.",
            )
        if served.machine_id != machine.pk:
            where = served.machine.name if served.machine else 'another server'
            raise DeployRefused(
                f"Staging runs on {where}, and feature environments deploy to {machine.name}. Staging's data can be "
                'copied only within one server or one infrastructure, so point both at the same one in Settings.',
            )
        if not AgentVersion.copies_staging_data(machine):
            raise DeployRefused(
                f"{machine.name} runs an older runner, which cannot copy staging's data. Update it from your workspace "
                'settings, under Machines, then deploy again.',
            )
        return staging.label
