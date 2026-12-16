"""`MachineAddresses` — where projects deployed to a machine are served: `<label>.<subdomain>.<MACHINE_DOMAIN>`."""

from __future__ import annotations

import secrets

from django.conf import settings
from django.utils.text import slugify

from apps.machines.models import Machine

__all__ = ['MachineAddresses']

#: Room left in a 63-character address part for the random end.
NAME_PART = 40
#: The image registry's part of the first manager's addresses, on an infrastructure of more than one server.
REGISTRY_LABEL = 'blacksmith-registry'


class MachineAddresses:
    @staticmethod
    def available() -> bool:
        return bool(settings.MACHINE_DOMAIN)

    @classmethod
    def host(cls, machine: Machine, label: str) -> str:
        return f'{label}.{cls.subdomain(machine)}.{settings.MACHINE_DOMAIN}'

    @classmethod
    def registry(cls, machine: Machine) -> str:
        """Where the images deployed across its infrastructure's servers are kept, behind its router."""
        return cls.host(machine, REGISTRY_LABEL)

    @staticmethod
    def subdomain(machine: Machine) -> str:
        """Its own, made from its name the first time something deploys to it (`staging-box-3f9a`), and kept when it
        is renamed: addresses already handed out keep working. Its DNS record follows."""
        if machine.subdomain:
            return machine.subdomain
        from apps.machines.tasks import point_machine_dns

        base = slugify(machine.name)[:NAME_PART].strip('-') or 'server'
        while True:
            candidate = f'{base}-{secrets.token_hex(2)}'
            if not Machine.objects.filter(subdomain=candidate).exists():
                break
        Machine.objects.filter(pk=machine.pk, subdomain__isnull=True).update(subdomain=candidate)
        machine.refresh_from_db(fields=['subdomain'])
        point_machine_dns.delay(str(machine.pk))
        return machine.subdomain
