"""`EnvironmentMoves` — an environment taken off a server: one that deployed to another infrastructure than before,
once its new deploy has gone live, its data kept; or a branch taken down, its data gone with it."""

from __future__ import annotations

from typing import Any

from apps.machines.enums import MachineState
from apps.machines.models import Machine
from apps.machines.services import AgentChannel, AgentVersion

from apps.deployments.enums import DeploymentState
from apps.deployments.models import Deployment, LeftEnvironment

__all__ = ['EnvironmentMoves']


class EnvironmentMoves:
    @classmethod
    def settled(cls, deployment: Deployment) -> None:
        """A deploy that went live: the server the environment ran on before, if another, is told to take it off; this
        one, if it was waiting to take it off, no longer is."""
        LeftEnvironment.objects.filter(machine_id=deployment.machine_id, name=deployment.name).delete()
        before = (
            Deployment.objects.filter(environment_id=deployment.environment_id, state=DeploymentState.SUCCEEDED)
            .exclude(pk=deployment.pk).order_by('-created_at').values_list('machine_id', flat=True).first()
        )
        if deployment.environment_id is None or before is None or before == deployment.machine_id:
            return
        machine = Machine.objects.filter(pk=before).first()
        if machine is not None:
            cls.take_off(machine, deployment.name)

    @classmethod
    def take_off(cls, machine: Machine, name: str, *, purge: bool = False) -> None:
        """Kept until its runner says it is done, and sent now if it is there and can do it."""
        left, _ = LeftEnvironment.objects.get_or_create(machine=machine, name=name, defaults={'purge': purge})
        if purge and not left.purge:
            left.purge = True
            left.save(update_fields=['purge', 'updated_at'])
        if machine.state == MachineState.ONLINE:
            cls._send(machine, name, purge=left.purge)

    @classmethod
    def pending(cls, machine_id: Any) -> list[dict]:
        """What a runner that has just connected still has to take off, as it is sent; nothing it is too old to do."""
        machine = Machine.objects.filter(pk=machine_id).first()
        if machine is None:
            return []
        return [
            cls._message(name, purge=purge)
            for name, purge in LeftEnvironment.objects.filter(machine_id=machine_id).values_list('name', 'purge')
            if cls._can(machine, purge=purge)
        ]

    @staticmethod
    def removed(machine_id: Any, message: dict) -> None:
        """Its runner took it off: nothing left to ask. One it could not is asked again when it next connects."""
        if message.get('ok') is True:
            LeftEnvironment.objects.filter(machine_id=machine_id, name=str(message.get('name') or '')).delete()

    @classmethod
    def _send(cls, machine: Machine, name: str, *, purge: bool) -> None:
        if cls._can(machine, purge=purge):
            AgentChannel.send(machine.pk, {'type': 'machine.environment_remove', **cls._message(name, purge=purge)})

    @staticmethod
    def _can(machine: Machine, *, purge: bool) -> bool:
        """A runner too old to take its data too is left the purge until it is updated, not sent a plain removal."""
        return AgentVersion.purges_environments(machine) if purge else AgentVersion.removes_environments(machine)

    @staticmethod
    def _message(name: str, *, purge: bool) -> dict:
        return {'name': name, **({'purge': True} if purge else {})}
