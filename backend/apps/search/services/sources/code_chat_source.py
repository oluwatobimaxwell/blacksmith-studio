"""`CodeChatSource`: the caller's own studio chats in the project."""

from __future__ import annotations

from django.db.models import QuerySet

from apps.ai.models import Message
from apps.ai.utils.content_blocks import text_from_blocks
from apps.search.services.sources.chat_source import ChatSource
from apps.search.services.sources.chat_transcript import ChatTranscript
from apps.search.services.sources.context import SearchContext
from apps.search.services.sources.message_text import MessageText
from apps.search.services.sources.run_trail_text import RunTrailText
from apps.sprints.models import ProjectSession, TaskMessage, TaskRunTrail
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.utils.enums import ProjectSessionKind


class CodeChatSource(ChatSource):
    """The studio opens its agent's chats; the older kinds kept for their history are left out."""

    kind = 'session'
    model = ProjectSession

    def scoped(self, ctx: SearchContext) -> QuerySet:
        return ProjectSessionService.of_person(ctx.project, ctx.user).filter(kind=ProjectSessionKind.AGENT)

    def transcripts(self, ctx: SearchContext) -> list[ChatTranscript]:
        chats = self.scoped(ctx)
        return [
            # What the person said, kept from the moment it is sent, before any turn reads it.
            ChatTranscript(
                TaskMessage.objects.filter(session__in=chats),
                chat_field='session_id', text_field='body', line_field='body',
            ),
            # What the teammate's finished turns showed: replies, plans, questions and the answers to them.
            ChatTranscript(
                RunTrailText.annotated(TaskRunTrail.objects.filter(run__session__in=chats)),
                chat_field='run__session_id', text_field='_text', line_field='_text',
            ),
            # What each turn closed with, written to the chat's conversation.
            ChatTranscript(
                MessageText.annotated(
                    Message.objects.filter(conversation__project_sessions__in=chats, deleted_at__isnull=True),
                ),
                chat_field='conversation__project_sessions__id', text_field='_text', line_field='content_blocks',
                line_of=text_from_blocks,
            ),
        ]
