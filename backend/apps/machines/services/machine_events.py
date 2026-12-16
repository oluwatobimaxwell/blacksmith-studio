"""`MachineEvents` — the one place a workspace's servers are pushed from: a server as it last reported, arrived or
dropped; an infrastructure whole when its servers' roles or its main change; and each minute's reading for the charts."""

from __future__ import annotations

from typing import Any

from apps.realtime_v2 import RealtimeBus

from apps.machines.models import Infrastructure, Machine
from apps.machines.services.infrastructures import Infrastructures

__all__ = ['MachineEvents']


class MachineEvents:
    """To who may manage the workspace's machines, as the lists these keep current are shown to."""

    @staticmethod
    def node_changed(machine_ids: Any) -> None:
        """Each server as the workspace settings list it, after it reported, arrived or dropped."""
        from apps.machines.serializers import MachineSerializer

        ids = machine_ids if isinstance(machine_ids, (list, tuple, set)) else [machine_ids]
        for machine in Machine.objects.filter(pk__in=list(ids)).select_related('infrastructure__project'):
            RealtimeBus.infrastructure.publish(machine.organization_id, 'node', machine=MachineSerializer(machine).data)

    @staticmethod
    def infrastructure_changed(infrastructure_id: Any) -> None:
        """An infrastructure whole, with each of its servers: after a change of their roles, or of its main."""
        from apps.machines.serializers import InfrastructureSerializer

        organization_id = Infrastructure.objects.filter(pk=infrastructure_id).values_list('organization_id', flat=True).first()
        infrastructure = Infrastructures.listed(organization_id).filter(pk=infrastructure_id).first() if organization_id else None
        if infrastructure is not None:
            RealtimeBus.infrastructure.publish(
                organization_id, 'changed', infrastructure=InfrastructureSerializer(infrastructure).data,
            )

    @staticmethod
    def disk_changed(machine: Machine) -> None:
        """Its disk as it now stands: a survey arrived, a cleanup started or finished, or an ask failed."""
        from apps.machines.services.machine_disk import MachineDisk

        RealtimeBus.machine_disk.publish(machine.organization_id, 'changed', machine=str(machine.pk), disk=MachineDisk.state(machine))

    @staticmethod
    def sampled(machine: Machine) -> None:
        """A new point on the server's charts."""
        RealtimeBus.machine_sample.publish(machine.organization_id, 'sampled', machine=str(machine.pk))
