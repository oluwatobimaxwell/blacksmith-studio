from __future__ import annotations

from typing import Any

from apps.realtime_v2.audience import Audience
from apps.realtime_v2.channel import Channel
from apps.realtime_v2.publisher import ChannelPublisher
from apps.realtime_v2.utils import ChannelKind, EventType


class Topic:
    """One kind of message, and the kind of channel it goes to."""

    def __init__(self, event: EventType, kind: ChannelKind) -> None:
        self.event = event
        self.kind = kind

    def publish(self, to: Any, action: str, **data: Any) -> None:
        """Send `action` with `data` to everyone on the `to` channel, once the transaction commits."""
        self._send(Channel(self.kind, str(to)), action, data)

    def publish_to_owner(self, to: Any, owner_id: Any, action: str, **data: Any) -> None:
        """Send to the owner of what it is about alone, on the `to` channel they already listen on: a chat's messages,
        say, which are theirs. Nobody gets it while it has no owner."""
        if owner_id is not None:
            self._send(Channel(self.kind, str(to)), action, data, Audience.only(owner_id))

    def publish_to_others(self, to: Any, owner_id: Any, action: str, **data: Any) -> None:
        """Send to everyone on the `to` channel but the owner: the public form of something the owner gets whole."""
        self._send(Channel(self.kind, str(to)), action, data, Audience.all_but(owner_id) if owner_id is not None else None)

    def publish_to_user(self, user_id: Any, action: str, **data: Any) -> None:
        """The same, to one person wherever they are: every socket is on its own user channel."""
        self._send(Channel(ChannelKind.USER, str(user_id)), action, data)

    async def apublish(self, to: Any, action: str, **data: Any) -> None:
        """`publish` from async code, sent immediately."""
        await ChannelPublisher.apublish(Channel(self.kind, str(to)), self.event, {'action': action, **data})

    def _send(self, channel: Channel, action: str, data: dict[str, Any], audience: Audience | None = None) -> None:
        ChannelPublisher.publish(channel, self.event, {'action': action, **data}, audience=audience)
