"""`MachineDns` — the record pointing a machine's addresses, `*.<subdomain>.<MACHINE_DOMAIN>`, at where it is."""

from __future__ import annotations

import logging

from django.conf import settings

from clients.cloudflare import CloudflareDns, CloudflareError

from apps.machines.models import Machine
from apps.machines.services.machine_reach import MachineReach

__all__ = ['MachineDns']

logger = logging.getLogger(__name__)


class MachineDns:
    """Kept to the address its agent connects from, so a server that moves keeps its addresses. Without a Cloudflare
    token and zone, nothing is done: local development uses `*.localhost`."""

    def __init__(self, client: CloudflareDns | None = None) -> None:
        configured = settings.MACHINE_DNS_TOKEN and settings.MACHINE_DNS_ZONE_ID
        self._client = client or (CloudflareDns(settings.MACHINE_DNS_TOKEN, settings.MACHINE_DNS_ZONE_ID) if configured else None)

    def point(self, machine: Machine) -> None:
        if self._client is None or not machine.subdomain or not MachineReach.is_public(machine.public_ip):
            return
        name = f'*.{machine.subdomain}.{settings.MACHINE_DOMAIN}'
        try:
            if machine.dns_record_id:
                self._client.point(machine.dns_record_id, machine.public_ip)
                return
            # One made before its id was kept, such as by a try that failed after Cloudflare took it, is taken over.
            record_id = self._client.find_a(name)
            if record_id:
                self._client.point(record_id, machine.public_ip)
            else:
                record_id = self._client.create_a(name, machine.public_ip)
        except CloudflareError:
            logger.exception('machines: could not point DNS for machine=%s', machine.pk)
            raise
        Machine.objects.filter(pk=machine.pk).update(dns_record_id=record_id)

    def forget(self, record_id: str) -> None:
        """The record of a machine removed."""
        if self._client is not None and record_id:
            self._client.delete(record_id)
