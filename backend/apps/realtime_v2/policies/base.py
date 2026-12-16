from __future__ import annotations

from abc import ABC, abstractmethod
from collections.abc import Awaitable, Callable

from utils.uuid_text import UuidText

from apps.realtime_v2.utils import ChannelKind


class ChannelPolicy(ABC):
    """Who may join the channels of one kind."""

    kind: ChannelKind
    #: Whether clients may send on these channels, or only the server.
    allows_send: bool = False
    #: Runs from a socket's join until it leaves or drops, when it is cancelled, given the channel's key; none for
    #: channels where nothing does.
    while_joined: Callable[[str], Awaitable[None]] | None = None

    @abstractmethod
    async def allows(self, user, key: str) -> bool:
        ...

    @staticmethod
    def is_uuid(key: str) -> bool:
        return UuidText.is_valid(key)
