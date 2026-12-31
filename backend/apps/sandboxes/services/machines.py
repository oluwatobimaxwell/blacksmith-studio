"""`SandboxMachines` — a ticket's or a project session's sandboxes, as its page shows them."""

from __future__ import annotations

import logging
from typing import Any

from django.db.models import Prefetch
from django.utils import timezone

from apps.sandboxes.models import Sandbox, SandboxOperation
from apps.sandboxes.services.machine_reading import MachineReading
from apps.sandboxes.services.subject import SandboxSubject, Subject
from apps.sandboxes.services.workspace_sandbox_events import WorkspaceSandboxEvents

__all__ = ['SandboxMachines']

logger = logging.getLogger(__name__)

#: The newest, which is every one it had but on a long-lived ticket or session.
SHOWN = 10


class SandboxMachines:
    """One builder for the endpoint and the socket. The whole list is sent
    after every change to one of them, so the page is right whatever it
    missed; readings go out on their own, every few seconds."""

    def snapshot(self, subject: Subject) -> dict[str, Any]:
        """A ticket's sandboxes, or a project session's."""
        from apps.sandboxes.serializers import SandboxMachineSerializer

        target = SandboxSubject.of(subject)
        records = list(
            Sandbox.objects.filter(**target.owner())
            .prefetch_related(Prefetch(
                'operations', queryset=SandboxOperation.objects.filter(ended_at__isnull=True), to_attr='open_leases',
            ))
            .order_by('-created_at')[:SHOWN],
        )
        reading = MachineReading()
        for record in records:
            record.reading = reading.last(record.pk) if record.is_live else None
        return {
            **target.ids(),
            'at': timezone.now().isoformat(),
            'machines': SandboxMachineSerializer(records, many=True).data,
        }

    def publish(self, record: Sandbox) -> None:
        """Never raises: the rows are the record. The workspace's lists of sandboxes are told too."""
        from apps.realtime_v2 import RealtimeBus

        WorkspaceSandboxEvents.changed(record)
        kept_for = record.task or record.session
        if kept_for is None:
            return
        try:
            RealtimeBus.sandbox.publish(record.project_id, 'machines', **self.snapshot(kept_for))
        except Exception:
            logger.warning('sandbox: could not send the machines kept for %s', kept_for.pk, exc_info=True)
