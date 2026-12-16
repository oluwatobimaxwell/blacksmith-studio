"""`MainHandover` — another manager made an infrastructure's main: what is pinned to the main copied to it, and its
addresses pointed at it."""

from __future__ import annotations

from typing import Any

from django.db import transaction

from utils.uuid_text import UuidText

from apps.machines.enums import MachineState, NodeRole
from apps.machines.errors import MachineRefused
from apps.machines.models import Infrastructure, Machine
from apps.machines.runner_reason import RunnerReason
from apps.machines.services.agent_channel import AgentChannel
from apps.machines.services.agent_version import AgentVersion
from apps.machines.services.infrastructures import Infrastructures
from apps.machines.services.machine_events import MachineEvents
from apps.machines.services.swarm_membership import SwarmMembership

__all__ = ['MainHandover']



class MainHandover:
    """The main's runner stops each service pinned to it, the registry too, copies their volumes to the next main and
    starts them there. Once it says so, the main's subdomain and DNS record move to the next one, so every address
    stays as it was, and its router starts. Its old router stays up for whoever still resolves the old address."""

    @classmethod
    def start(cls, infrastructure: Infrastructure, to: Machine, *, removes_main: bool = False) -> None:
        main = Infrastructures.node(infrastructure)
        problem = cls.problem(infrastructure, main, to)
        if problem:
            raise MachineRefused(problem)
        started = Infrastructure.objects.filter(pk=infrastructure.pk, handing_to__isnull=True).update(
            handing_to=to, removes_main=removes_main, handover_error='',
        )
        if not started:
            raise MachineRefused(f'{infrastructure.name} is already moving to another main server.')
        AgentChannel.send(main.pk, {'type': 'machine.swarm', 'message': {
            'type': 'swarm_handover', 'id': str(infrastructure.pk), 'to': to.facts['swarm_node_id'],
        }})
        MachineEvents.infrastructure_changed(infrastructure.pk)

    @staticmethod
    def problem(infrastructure: Infrastructure, main: Machine | None, to: Machine | None) -> str:
        """Why it cannot be handed over to `to` now, or nothing."""
        if main is None or to is None or to.infrastructure_id != infrastructure.pk:
            return f'Pick a server of {infrastructure.name}.'
        if to == main:
            return f'{to.name} is the main server already.'
        if to.role != NodeRole.MANAGER or not SwarmMembership.has_joined(to):
            return f'{to.name} is not a manager. Only a manager can become the main server.'
        if main.state != MachineState.ONLINE:
            return f'{main.name} is offline, so what runs on it cannot be copied. Wait until it is back.'
        if to.state != MachineState.ONLINE:
            return f'{to.name} is offline. Wait until it is back.'
        if not AgentVersion.moves_services(main) or not AgentVersion.moves_services(to):
            return f'Update the runners of {infrastructure.name} first: theirs cannot hand over the main server.'
        busy = Infrastructures.busy(infrastructure)
        if busy:
            return busy
        return ''

    @staticmethod
    def next_main(infrastructure: Infrastructure, main: Machine) -> Machine | None:
        """The oldest other manager online and in its swarm, to take over from the main."""
        managers = infrastructure.nodes.exclude(pk=main.pk).filter(role=NodeRole.MANAGER, state=MachineState.ONLINE).order_by('created_at')
        return next((node for node in managers if SwarmMembership.has_joined(node)), None)

    @classmethod
    def finished(cls, machine_id: Any, message: dict) -> None:
        """The main's word: on success the next main takes over, else why not is kept and nothing moves."""
        from apps.machines.tasks import forget_machine_dns, point_machine_dns
        from apps.machines.services.machine_links import MachineLinks

        infrastructure_id = str(message.get('id') or '')
        if not UuidText.is_valid(infrastructure_id):
            return
        infrastructure = Infrastructure.objects.filter(pk=infrastructure_id, handing_to__isnull=False).select_related('handing_to').first()
        if infrastructure is None:
            return
        main = Infrastructures.node(infrastructure)
        if main is None or str(main.pk) != str(machine_id):
            return
        to = infrastructure.handing_to
        if not message.get('ok'):
            Infrastructure.objects.filter(pk=infrastructure.pk).update(
                handing_to=None, removes_main=False, handover_error=RunnerReason.of(message),
            )
            MachineEvents.infrastructure_changed(infrastructure.pk)
            return
        replaced = to.dns_record_id
        with transaction.atomic():
            Machine.objects.filter(pk=main.pk).update(subdomain=None, dns_record_id='')
            Machine.objects.filter(pk=to.pk).update(subdomain=main.subdomain, dns_record_id=main.dns_record_id)
            Infrastructure.objects.filter(pk=infrastructure.pk).update(main=to, handing_to=None, removes_main=False)
            # What was placed on the main moved with it, to where a service without a placement runs.
            main.placements.all().delete()
        if replaced and replaced != main.dns_record_id:
            forget_machine_dns.delay(replaced)
        if main.subdomain:
            point_machine_dns.delay(str(to.pk))
        AgentChannel.send(to.pk, {'type': 'machine.swarm', 'message': {'type': 'swarm_take_main'}})
        if infrastructure.removes_main:
            main.refresh_from_db()
            MachineLinks.remove(main)
        MachineEvents.infrastructure_changed(infrastructure.pk)
