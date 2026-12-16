from __future__ import annotations

from apps.realtime_v2.utils import ChannelKind
from apps.realtime_v2.policies.base import ChannelPolicy


class ConversationChannelPolicy(ChannelPolicy):
    """`conv:<id>`: users taking part in the conversation."""

    kind = ChannelKind.CONVERSATION
    allows_send = True

    async def allows(self, user, key: str) -> bool:
        from apps.ai.models import Conversation

        if not self.is_uuid(key):
            return False
        conversation = await Conversation.objects.filter(pk=key).afirst()
        return conversation is not None and await conversation.ahas_participant(user)
