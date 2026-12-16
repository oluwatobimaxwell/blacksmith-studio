from __future__ import annotations

from apps.realtime_v2.utils import ChannelKind
from apps.realtime_v2.policies.base import ChannelPolicy


class CallChannelPolicy(ChannelPolicy):
    """`call:<id>`: the caller and anyone else on the call."""

    kind = ChannelKind.CALL

    async def allows(self, user, key: str) -> bool:
        from apps.ai.models import Call

        if not self.is_uuid(key):
            return False
        call = await Call.objects.filter(pk=key).afirst()
        return call is not None and await call.ahas_participant(user)
