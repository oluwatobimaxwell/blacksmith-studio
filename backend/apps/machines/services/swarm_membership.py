"""`SwarmMembership` — the servers of an infrastructure of more than one node, joined into one swarm by their runners,
and a server taken out of it."""

from __future__ import annotations

from typing import Any

from apps.machines.enums import DeployMode, MachineState, NodeRole
from apps.machines.models import Infrastructure, Machine
from apps.machines.runner_reason import RunnerReason
from apps.machines.services.agent_channel import AgentChannel
from apps.machines.services.agent_version import AgentVersion
from apps.machines.services.infrastructures import Infrastructures
from apps.machines.services.machine_events import MachineEvents

__all__ = ['SwarmMembership']

#: A swarm goes on while most of its managers are: three outlast one lost, two outlast none, so it has one or three.
MANAGERS = 3


class SwarmMembership:
    """We never hold a join token: the manager's runner hands one back, and it is passed straight on to the server
    joining. Looked at each time a runner connects, so a server added while its manager was away joins once both are
    back."""

    @staticmethod
    def reported(machine_id: Any) -> None:
        """After a runner says what its server is: the manager asked to let in each worker online and not yet in its
        swarm, and to keep three managers."""
        # Its servers read once, for every question below.
        infrastructure = Infrastructure.objects.prefetch_related('nodes').filter(nodes__pk=machine_id).first()
        if infrastructure is None or Infrastructures.mode(infrastructure) != DeployMode.SWARM:
            return
        manager = Infrastructures.node(infrastructure)
        if manager is None or manager.state != MachineState.ONLINE or not AgentVersion.runs_swarm(manager):
            return
        waiting = [
            str(node.pk) for node in infrastructure.nodes.all()
            if node.role == NodeRole.WORKER and node.state == MachineState.ONLINE and not SwarmMembership.has_joined(node)
        ]
        if waiting:
            AgentChannel.send(manager.pk, {'type': 'machine.swarm', 'message': {'type': 'swarm_ensure', 'for': waiting}})
        SwarmMembership.balance(infrastructure)

    @staticmethod
    def has_joined(machine: Machine) -> bool:
        """In its infrastructure's swarm, as its runner last said, with the node id Swarm knows it by."""
        facts = machine.facts or {}
        return facts.get('swarm_state') == 'active' and bool(facts.get('swarm_node_id'))

    @staticmethod
    def balance(infrastructure: Any) -> None:
        """Three managers once three servers are in its swarm, one before: its main and the oldest of the others online,
        the main asked to promote and demote. Never the main demoted. Their roles change once the main says so."""
        main = Infrastructures.node(infrastructure)
        if main is None or main.state != MachineState.ONLINE or not AgentVersion.moves_services(main):
            return
        others = [
            node for node in sorted(infrastructure.nodes.all(), key=lambda node: node.created_at)
            if node.pk != main.pk and SwarmMembership.has_joined(node)
        ]
        wanted = MANAGERS - 1 if len(others) + 1 >= MANAGERS else 0
        managers = [node for node in others if node.role == NodeRole.MANAGER]
        workers = [node for node in others if node.role == NodeRole.WORKER and node.state == MachineState.ONLINE]
        promote = workers[:max(wanted - len(managers), 0)]
        demote = managers[wanted:]
        if promote or demote:
            AgentChannel.send(main.pk, {'type': 'machine.swarm', 'message': {
                'type': 'swarm_roles',
                'promote': [node.facts['swarm_node_id'] for node in promote],
                'demote': [node.facts['swarm_node_id'] for node in demote],
            }})

    @staticmethod
    def roles_set(machine_id: Any, message: dict) -> None:
        """The main's word on each node's role, taken for its servers."""
        main = Machine.objects.select_related('infrastructure').filter(pk=machine_id).first()
        roles = message.get('roles')
        if main is None or not isinstance(roles, dict) or Infrastructures.node(main.infrastructure) != main:
            return
        for node in main.infrastructure.nodes.exclude(pk=main.pk):
            role = roles.get((node.facts or {}).get('swarm_node_id'))
            if role in (NodeRole.MANAGER, NodeRole.WORKER) and role != node.role:
                node.role = role
                node.save(update_fields=['role', 'updated_at'])
        MachineEvents.infrastructure_changed(main.infrastructure_id)

    @staticmethod
    def ready(machine_id: Any, message: dict) -> None:
        """The manager's answer: how to join, passed to each worker it was asked about, of its own infrastructure."""
        manager = Machine.objects.filter(pk=machine_id, role=NodeRole.MANAGER).first()
        if manager is None or not message.get('ok'):
            return
        asked = [str(each) for each in message.get('for') or []]
        for node in manager.infrastructure.nodes.filter(pk__in=asked, role=NodeRole.WORKER):
            AgentChannel.send(node.pk, {'type': 'machine.swarm', 'message': {
                'type': 'swarm_join', 'address': str(message.get('address') or ''), 'token': str(message.get('token') or ''),
            }})

    @classmethod
    def joined(cls, machine_id: Any, message: dict) -> None:
        """A worker in its swarm, or why it could not be, shown on its server."""
        machine = Machine.objects.filter(pk=machine_id).first()
        if machine is None:
            return
        if message.get('ok'):
            machine.facts = {**(machine.facts or {}), 'swarm_node_id': str(message.get('node_id') or '')[:64], 'swarm_state': 'active'}
            machine.swarm_error = ''
        else:
            machine.swarm_error = RunnerReason.of(message)
        machine.save(update_fields=['facts', 'swarm_error', 'updated_at'])
        MachineEvents.node_changed(machine.pk)
        if message.get('ok'):
            cls.balance(machine.infrastructure)

    @staticmethod
    def drain(machine: Machine) -> None:
        """A server about to be removed, other than the main: the main demotes it, moves what runs on it to the other
        servers and takes it out."""
        node_id = (machine.facts or {}).get('swarm_node_id')
        manager = Infrastructures.node(machine.infrastructure)
        if not node_id or manager is None or manager == machine or manager.state != MachineState.ONLINE:
            return
        AgentChannel.send(manager.pk, {'type': 'machine.swarm', 'message': {'type': 'swarm_drain', 'node_id': node_id}})
