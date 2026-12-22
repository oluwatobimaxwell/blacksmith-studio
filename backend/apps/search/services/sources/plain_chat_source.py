"""`PlainChatSource`: the caller's own plain chats in the project."""

from __future__ import annotations

from django.db.models import QuerySet

from apps.ai.models import Conversation, Message
from apps.ai.utils.content_blocks import text_from_blocks
from apps.search.services.sources.chat_source import ChatSource
from apps.search.services.sources.chat_transcript import ChatTranscript
from apps.search.services.sources.context import SearchContext
from apps.search.services.sources.message_text import MessageText
from apps.sprints.services.chats.origin_chat import OriginChat


class PlainChatSource(ChatSource):
    kind = 'chat'
    model = Conversation

    def scoped(self, ctx: SearchContext) -> QuerySet:
        return OriginChat.of_person(ctx.project, ctx.user)

    def transcripts(self, ctx: SearchContext) -> list[ChatTranscript]:
        return [
            ChatTranscript(
                MessageText.annotated(
                    Message.objects.filter(conversation__in=self.scoped(ctx), deleted_at__isnull=True),
                ),
                chat_field='conversation_id', text_field='_text', line_field='content_blocks', line_of=text_from_blocks,
            ),
        ]
