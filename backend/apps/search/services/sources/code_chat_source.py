"""`CodeChatSource`: the caller's own code chats in the project."""

from __future__ import annotations

from django.db.models import QuerySet

from apps.search.services.sources.chat_source import ChatSource
from apps.search.services.sources.context import SearchContext
from apps.sprints.models import ProjectSession
from apps.sprints.services.chats.project_session_service import ProjectSessionService


class CodeChatSource(ChatSource):
    kind = 'session'
    model = ProjectSession
    conversation_field = 'conversation_id'

    def scoped(self, ctx: SearchContext) -> QuerySet:
        return ProjectSessionService.of_person(ctx.project, ctx.user)
