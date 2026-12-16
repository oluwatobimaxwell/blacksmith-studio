"""`Audience` — who on a channel a message is for, when it is not everyone on it."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

__all__ = ['Audience']


@dataclass(frozen=True)
class Audience:
    """One person on the channel, or everyone on it but them. Checked by each socket as the message reaches it, so a
    private message rides the channel the page already listens on and is never written to anyone else's socket."""

    user_id: str
    #: True for everyone but `user_id`; False for `user_id` alone.
    excluding: bool = False

    @classmethod
    def only(cls, user_id: Any) -> 'Audience':
        return cls(str(user_id))

    @classmethod
    def all_but(cls, user_id: Any) -> 'Audience':
        return cls(str(user_id), excluding=True)

    def as_message(self) -> dict[str, Any]:
        return {'audience': {'user_id': self.user_id, 'excluding': self.excluding}}

    @staticmethod
    def admits(message: dict[str, Any], user_id: Any) -> bool:
        """Whether a channel-layer message is for the socket of `user_id`."""
        audience = message.get('audience')
        if not audience:
            return True
        is_them = audience['user_id'] == str(user_id)
        return not is_them if audience['excluding'] else is_them
