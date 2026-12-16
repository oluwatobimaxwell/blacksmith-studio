"""`MachineReach` — whether a machine can be reached from the internet on the ports previews are served on."""

from __future__ import annotations

import ipaddress
import socket

from django.utils import timezone

from apps.machines.models import Machine

__all__ = ['MachineReach']

PORTS = {'http': 80, 'https': 443}
TIMEOUT_SECONDS = 3


class MachineReach:
    """Asked from our side, as a visitor to a preview would: a connection opened and closed, nothing sent. Only a
    public address is tried, so a machine cannot point us at a private network."""

    def check(self, machine: Machine) -> dict:
        reach = {name: self._opens(machine.public_ip, port) for name, port in PORTS.items()}
        machine.reach = {**reach, 'checked_at': timezone.now().isoformat()}
        machine.save(update_fields=['reach', 'updated_at'])
        return machine.reach

    @staticmethod
    def is_public(address: str | None) -> bool:
        """An address on the internet, not a private, reserved or made-up one."""
        try:
            return bool(address) and ipaddress.ip_address(address).is_global
        except ValueError:
            return False

    @classmethod
    def _opens(cls, address: str | None, port: int) -> bool:
        if not cls.is_public(address):
            return False
        try:
            with socket.create_connection((address, port), timeout=TIMEOUT_SECONDS):
                return True
        except OSError:
            return False
