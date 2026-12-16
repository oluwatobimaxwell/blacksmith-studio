from __future__ import annotations

from apps.realtime_v2.utils import ChannelKind
from apps.realtime_v2.policies.base import ChannelPolicy


class UserChannelPolicy(ChannelPolicy):
    """`user:<id>`: only that user."""

    kind = ChannelKind.USER

    async def allows(self, user, key: str) -> bool:
        return str(user.id) == key
