"""Every event that may cross a WebSocket, declared once.

The bug this exists to make impossible: a publisher named a message
`pr_review.started`, Channels turned that into a method name, and the
consumer — in a different app — had never grown it. Channels raises on
an unhandled type, and the exception killed the socket, so one PR
review dropped the live feed for every user on the project.

The contract used to be a string on one side and a method name on the
other, with nothing connecting them. Here an event is a class: the
publisher constructs it, the transport carries it under a single
routing key, and the consumer forwards it without knowing its name.
There is no second place to register anything, so there is no second
place to forget.

Payloads carry ids and enough to route a refetch — never state. The
channel layer is fire-and-forget (no persistence, no replay), so a
dropped event has to cost staleness rather than a wrong cache. See
`docs/websocket-architecture.md`.
"""

from __future__ import annotations

from abc import abstractmethod
from dataclasses import dataclass
from typing import Any, ClassVar

from apps.realtime.streams import Stream


@dataclass(frozen=True)
class RealtimeEvent:
    """One thing that changed, addressed to a stream."""

    stream: ClassVar[Stream]
    type: ClassVar[str]

    #: Every concrete event, keyed by wire type. Populated by
    #: `__init_subclass__` as each app's `events` module is imported —
    #: which its publisher does, so anything publishable is registered
    #: by the time it can be published. Deliberately not autodiscovered
    #: at app-load: importing every app's modules that early couples
    #: this package to their import order, and did surface a latent
    #: cycle when tried. The contract test imports them explicitly.
    registry: ClassVar[dict[str, type['RealtimeEvent']]] = {}

    def __init_subclass__(cls, **kwargs: Any) -> None:
        super().__init_subclass__(**kwargs)
        # Abstract intermediates declare neither and are not registered.
        if not hasattr(cls, 'type') or not hasattr(cls, 'stream'):
            return
        existing = RealtimeEvent.registry.get(cls.type)
        if existing is not None and existing is not cls:
            raise ValueError(
                f'duplicate realtime event type {cls.type!r}: '
                f'{existing.__name__} and {cls.__name__}',
            )
        RealtimeEvent.registry[cls.type] = cls

    @property
    @abstractmethod
    def key(self) -> str:
        """The id scoping the stream — which project, which user."""

    @abstractmethod
    def payload(self) -> dict[str, Any]:
        """What the client receives beneath `type`."""

    @property
    def group(self) -> str:
        return self.stream.group(self.key)

    def frame(self) -> dict[str, Any]:
        """What reaches the browser.

        Flat, with `type` alongside the payload, because that is the
        shape every existing client handler already reads. The nesting
        the transport needs lives in `RealtimeBus`, not here.
        """
        return {'type': self.type, **self.payload()}
