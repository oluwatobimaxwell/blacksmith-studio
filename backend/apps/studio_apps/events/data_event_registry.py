"""`DataEventRegistry` — the data areas an app's backend can be sent events of."""

from __future__ import annotations

from typing import ClassVar

from apps.studio_apps.events.artifact_events import ArtifactEvents
from apps.studio_apps.events.data_events import DataEvents
from apps.studio_apps.events.ticket_events import TicketEvents

__all__ = ['DataEventRegistry']


class DataEventRegistry:
    SOURCES: ClassVar[tuple[DataEvents, ...]] = (TicketEvents(), ArtifactEvents())

    @classmethod
    def areas(cls) -> tuple[str, ...]:
        return tuple(source.area for source in cls.SOURCES)
