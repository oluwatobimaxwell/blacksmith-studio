"""`MachineJoin` — an agent swapping its join token for a secret of its own."""

from __future__ import annotations

from typing import Any

from django.db import transaction
from django.utils import timezone

from utils.secret_token import SecretToken

from apps.machines.enums import MachineState
from apps.machines.models import Machine
from apps.machines.services.machine_facts import MachineFacts

__all__ = ['MachineJoin']


class MachineJoin:
    @transaction.atomic
    def join(self, token: str, facts: Any) -> tuple[Machine, str] | None:
        """The machine the token was made for and its secret, once; None for a token unknown, used or expired."""
        machine = (
            Machine.objects.select_for_update()
            .filter(join_token_hash=SecretToken.hash(token or ''), state=MachineState.WAITING)
            .first()
        )
        if machine is None or not token or (machine.join_expires_at and machine.join_expires_at < timezone.now()):
            return None
        secret, secret_hash = SecretToken.mint()
        machine.secret_hash = secret_hash
        machine.join_token_hash = ''
        machine.join_expires_at = None
        machine.state = MachineState.OFFLINE
        machine.joined_at = timezone.now()
        machine.facts = MachineFacts.clean(facts)
        machine.save()
        return machine, secret
