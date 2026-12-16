"""`AgentUpdates` — asking an outdated agent to replace itself with the latest, between deploys."""

from __future__ import annotations

from typing import Any

from django.conf import settings
from django.core.cache import cache

from apps.deployments.enums import DeploymentState

from apps.machines.enums import MachineState
from apps.machines.models import Machine
from apps.machines.services.agent_channel import AgentChannel
from apps.machines.services.agent_version import AgentVersion

__all__ = ['AgentUpdates']

#: How often a machine is looked at again, unless it has just connected.
CHECK_EVERY_SECONDS = 10 * 60


class AgentUpdates:
    @classmethod
    def offer(cls, machine_id: Any, *, now: bool = False) -> None:
        """Asked as its agent reports: at once when it has just connected, else at most every ten minutes. Quietly
        nothing when it cannot update now; the next look asks again."""
        key = f'machines:{machine_id}:update-checked'
        if now:
            cache.set(key, True, CHECK_EVERY_SECONDS)
        elif not cache.add(key, True, CHECK_EVERY_SECONDS):
            return
        machine = Machine.objects.filter(pk=machine_id).first()
        if machine is not None and not cls.problem(machine):
            cls._send(machine)

    @classmethod
    def request(cls, machine: Machine) -> str:
        """Someone asked for it now: sent, or why it cannot be, in a sentence."""
        problem = cls.problem(machine)
        if not problem:
            cls._send(machine)
        return problem

    @staticmethod
    def problem(machine: Machine) -> str:
        """Why its agent cannot update itself now, or nothing."""
        if machine.state != MachineState.ONLINE:
            return f'{machine.name} is offline. It updates once it connects again.'
        if not AgentVersion.is_outdated(machine):
            return f'{machine.name} already runs the latest version.'
        if not AgentVersion.updates_itself(machine):
            return f'{machine.name} runs a version too old to update itself. Run the update command on it once.'
        if machine.deployments.filter(state=DeploymentState.RUNNING).exists():
            return f'{machine.name} is deploying now. It updates once that ends.'
        return ''

    @staticmethod
    def _send(machine: Machine) -> None:
        AgentChannel.send(machine.pk, {'type': 'machine.update', 'image': settings.MACHINE_AGENT_IMAGE})
