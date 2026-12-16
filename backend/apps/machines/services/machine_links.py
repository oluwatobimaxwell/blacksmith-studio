"""`MachineLinks` — linking a machine to a workspace, as the node of an infrastructure of its own or another server
of one, and taking it away."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

from django.db import transaction
from django.utils import timezone

from utils.secret_token import SecretToken

from apps.machines.enums import MachineState, NodeRole
from apps.machines.errors import MachineRefused
from apps.machines.models import Infrastructure, Machine
from apps.machines.services.agent_channel import AgentChannel
from apps.machines.services.agent_version import AgentVersion
from apps.machines.services.infrastructures import Infrastructures
from apps.machines.services.install_command import InstallCommand
from apps.machines.services.main_handover import MainHandover
from apps.machines.services.swarm_membership import SwarmMembership

__all__ = ['MachineLinks']

#: Long enough to get onto the machine and run it; a link not used by then is made again.
JOIN_LIFETIME = timedelta(hours=24)


class MachineLinks:
    def link(self, *, organization: Any, user: Any, name: str, project: Any = None) -> tuple[Machine, str]:
        """A machine waiting to join, and the command that joins it: the only node, and manager, of an infrastructure
        with its name, that `project`'s own when one links it for itself."""
        name = name.strip()
        with transaction.atomic():
            infrastructure = Infrastructure.objects.create(organization=organization, project=project, name=name, created_by=user)
            machine = Machine.objects.create(
                organization=organization, infrastructure=infrastructure, role=NodeRole.MANAGER, name=name, created_by=user,
            )
            Infrastructure.objects.filter(pk=infrastructure.pk).update(main=machine)
        return machine, self.command(machine)

    def add_node(self, infrastructure: Infrastructure, *, user: Any, name: str) -> tuple[Machine, str]:
        """Another server for `infrastructure`, waiting to join, and its command. It joins as a worker: the first node
        stays its one manager. Added before the manager connects, it joins once both are online; refused only while
        the manager says it runs a runner too old for a swarm."""
        manager = Infrastructures.node(infrastructure)
        if manager is None:
            raise MachineRefused(f'Add a first server to {infrastructure.name}, then more.')
        if AgentVersion.reported(manager) and not AgentVersion.runs_swarm(manager):
            raise MachineRefused(f'{manager.name} runs an older runner. Update it, then add servers to {infrastructure.name}.')
        machine = Machine.objects.create(
            organization_id=infrastructure.organization_id, infrastructure=infrastructure, role=NodeRole.WORKER,
            name=name.strip(), created_by=user,
        )
        return machine, self.command(machine)

    def command(self, machine: Machine) -> str:
        """A fresh command for a machine that has not joined yet: the last one stops working."""
        token, token_hash = SecretToken.mint()
        machine.join_token_hash = token_hash
        machine.join_expires_at = timezone.now() + JOIN_LIFETIME
        machine.save(update_fields=['join_token_hash', 'join_expires_at', 'updated_at'])
        return InstallCommand.line(token)

    @staticmethod
    def rename(machine: Machine, name: str) -> Machine:
        machine.name = name.strip()
        machine.save(update_fields=['name', 'updated_at'])
        return machine

    @staticmethod
    def remove(machine: Machine) -> bool:
        """Gone from the workspace, with its infrastructure when it was its last node, and its agent told to take itself
        off the machine: True. An agent offline now is refused when it comes back, and does the same then. A node of a
        swarm has its work moved to the others first. The main of several servers is handed over to another manager
        first, and removed once it is: False until then."""
        from apps.machines.tasks import forget_machine_dns

        infrastructure = machine.infrastructure
        held = machine.placements.select_related('environment').first()
        if held is not None:
            raise MachineRefused(
                f'Move {held.service} of {held.environment.label} off {machine.name} first, under Where services run.',
            )
        if Infrastructures.node(infrastructure) == machine and infrastructure.nodes.exclude(pk=machine.pk).exists():
            to = MainHandover.next_main(infrastructure, machine)
            if to is None:
                raise MachineRefused(
                    f'{machine.name} runs the deploys of {infrastructure.name}, and no other manager is online to take '
                    'over. Remove the other servers first.',
                )
            MainHandover.start(infrastructure, to, removes_main=True)
            return False
        SwarmMembership.drain(machine)
        machine_id, record_id = machine.pk, machine.dns_record_id
        with transaction.atomic():
            machine.delete()
            Infrastructure.objects.filter(pk=infrastructure.pk, nodes__isnull=True).delete()
        if record_id:
            forget_machine_dns.delay(record_id)
        AgentChannel.send(machine_id, {'type': 'machine.removed'})
        if Infrastructure.objects.filter(pk=infrastructure.pk).exists():
            SwarmMembership.balance(infrastructure)
        return True
