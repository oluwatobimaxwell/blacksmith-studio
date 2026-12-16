"""`MachinePresence` — whether a machine's agent is connected, and what it last said."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

from django.utils import timezone

from utils.secret_token import SecretToken

from apps.machines.enums import MachineState
from apps.machines.models import Machine
from apps.machines.services.agent_updates import AgentUpdates
from apps.machines.services.machine_events import MachineEvents
from apps.machines.services.machine_facts import MachineFacts
from apps.machines.services.machine_samples import MachineSamples
from apps.machines.services.swarm_membership import SwarmMembership

__all__ = ['MachinePresence']

#: An agent reports every 15s; one silent this long has gone, however its connection ended.
SILENT_FOR = timedelta(seconds=90)


class MachinePresence:
    @staticmethod
    def authenticate(secret: str) -> Machine | None:
        """The joined machine this secret belongs to, or None."""
        if not secret:
            return None
        return Machine.objects.filter(secret_hash=SecretToken.hash(secret)).exclude(state=MachineState.WAITING).first()

    @classmethod
    def arrived(cls, machine_id: Any, address: str | None) -> None:
        """Connected from `address`, as the connection says. Only for an agent that has never said where it is itself:
        a connection can come through proxies that put their own address there."""
        reported = Machine.objects.filter(pk=machine_id).values_list('facts__public_ip', flat=True).first()
        if not reported:
            cls._settle(machine_id, address)
        MachineEvents.node_changed(machine_id)

    @staticmethod
    def _settle(machine_id: Any, address: str | None) -> None:
        """Its address kept, whether previews could reach it there checked again, and its addresses pointed there if
        it moved."""
        from apps.machines.tasks import check_machine_reach, point_machine_dns

        moved = Machine.objects.filter(pk=machine_id, subdomain__isnull=False).exclude(public_ip=address).exists()
        Machine.objects.filter(pk=machine_id).update(public_ip=address, updated_at=timezone.now())
        check_machine_reach.delay(str(machine_id))
        if moved:
            point_machine_dns.delay(str(machine_id))
        else:
            MachinePresence._ensure_dns(machine_id)

    @staticmethod
    def _ensure_dns(machine_id: Any) -> None:
        """Its addresses' record made where it is still missing, as each time it connects: one that could not be made
        before, such as while DNS was not set up, is made once it can be."""
        from apps.machines.tasks import point_machine_dns

        if Machine.objects.filter(pk=machine_id, subdomain__isnull=False, dns_record_id='').exists():
            point_machine_dns.delay(str(machine_id))

    @classmethod
    def report(cls, machine_id: Any, message: Any) -> None:
        """The agent is there, and says what the machine is and uses."""
        given = message if isinstance(message, dict) else {}
        updates: dict[str, Any] = {'state': MachineState.ONLINE, 'last_seen_at': timezone.now()}
        if 'facts' in given:
            updates['facts'] = MachineFacts.clean(given['facts'])
        if 'usage' in given:
            updates['usage'] = MachineFacts.clean_usage(given['usage'])
        if 'containers' in given:
            updates['containers'] = MachineFacts.clean_containers(given['containers'])
        Machine.objects.filter(pk=machine_id).exclude(state=MachineState.WAITING).update(**updates, updated_at=timezone.now())
        if 'usage' in given:
            MachineSamples.record(machine_id)
        # Where it says it is wins over where its connection seemed to come from.
        reported = updates.get('facts', {}).get('public_ip')
        if reported and not Machine.objects.filter(pk=machine_id, public_ip=reported).exists():
            cls._settle(machine_id, reported)
        elif 'facts' in given:
            cls._ensure_dns(machine_id)
        # Its first report after connecting says its version; whether it should update is looked at then, and now and
        # then after, so it updates once a deploy that held it ends.
        AgentUpdates.offer(machine_id, now='facts' in given)
        if 'facts' in given:
            SwarmMembership.reported(machine_id)
        MachineEvents.node_changed(machine_id)

    @staticmethod
    def gone(machine_id: Any) -> None:
        if Machine.objects.filter(pk=machine_id, state=MachineState.ONLINE).update(state=MachineState.OFFLINE, updated_at=timezone.now()):
            MachineEvents.node_changed(machine_id)

    @staticmethod
    def sweep() -> list:
        """Offline, every machine online on paper that has not been heard from: a connection can die without
        saying so. Their ids."""
        silent = list(Machine.objects.filter(state=MachineState.ONLINE, last_seen_at__lt=timezone.now() - SILENT_FOR).values_list('pk', flat=True))
        Machine.objects.filter(pk__in=silent, state=MachineState.ONLINE).update(state=MachineState.OFFLINE, updated_at=timezone.now())
        MachineEvents.node_changed(silent)
        return silent
