"""`MachineReading` — the last CPU and memory reading of a sandbox, kept and sent."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from django.core.cache import cache
from django.utils import timezone

if TYPE_CHECKING:
    from services.developer.container import ContainerStats

__all__ = ['MachineReading']

#: A reading older than this says nothing about the machine now.
KEEP_SECONDS = 60


class MachineReading:
    """Kept in the cache rather than a table: a reading is stale seconds after
    it is taken, and the page only wants the latest, for its first paint."""

    def send(self, *, sandbox_id: str, kept_for: dict[str, str | None], project_id: str, stats: 'ContainerStats') -> None:
        """Keep it and send it to the page of the ticket or session it is `kept_for` (`SandboxSubject.ids`)."""
        from apps.realtime_v2 import RealtimeBus

        reading = {'at': timezone.now().isoformat(), **stats.as_dict()}
        cache.set(self._key(sandbox_id), reading, KEEP_SECONDS)
        RealtimeBus.sandbox_reading.publish(project_id, 'reading', **kept_for, sandbox_id=sandbox_id, reading=reading)

    def last(self, sandbox_id: Any) -> dict[str, Any] | None:
        return cache.get(self._key(sandbox_id))

    @staticmethod
    def _key(sandbox_id: Any) -> str:
        return f'sandbox:reading:{sandbox_id}'
