"""`PlainChatSource`: the caller's own plain chats in the project."""

from __future__ import annotations

from django.db.models import QuerySet

from apps.ai.models import Conversation
from apps.search.services.sources.chat_source import ChatSource
from apps.search.services.sources.context import SearchContext
from apps.sprints.services.chats.origin_chat import OriginChat


class PlainChatSource(ChatSource):
    kind = 'chat'
    model = Conversation
    conversation_field = 'pk'

    def scoped(self, ctx: SearchContext) -> QuerySet:
        return OriginChat.of_person(ctx.project, ctx.user)
