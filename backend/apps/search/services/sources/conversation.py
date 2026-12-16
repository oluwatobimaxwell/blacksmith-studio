"""Conversation sources — channels, what was said in them, and calls."""

from __future__ import annotations

from django.db.models import QuerySet, TextField
from django.db.models.functions import Cast

from apps.ai.models import Call, Conversation, ConversationKind, Message

from apps.search.services.search_hit import HitMeta, SearchHit
from apps.search.services.sources.base import SearchSource
from apps.search.services.sources.context import SearchContext


def channel_label(conversation) -> str:
    title = (conversation.title or '').strip()
    if not title:
        return 'Direct message'
    return title if title.startswith('#') else f'#{title}'


class ChannelSource(SearchSource):
    """Channels, and only channels.

    `Conversation` backs eight kinds — DMs, onboarding, kickoff, growth
    reviews, task threads, tutoring sessions. Only `CHANNEL` has a
    `/conversations/<id>` page; the rest are reached through the
    teammate, meeting or task surfaces that own them. Returning them
    all gave rows titled "Direct message" that opened on a route which
    does not list them, which is a search result that 404s.

    Lexical only — a channel is a name, and a name is not prose.
    Embedding "#code-review" buys nothing a substring match does not
    already give, and would put every channel within cosine reach of
    every other.
    """

    kind = 'channel'
    model = Conversation
    lexical_fields = ('title',)

    def scoped(self, ctx: SearchContext) -> QuerySet:
        return Conversation.objects.filter(
            project=ctx.project,
            kind=ConversationKind.CHANNEL,
            participants__user=ctx.user,
        ).distinct()

    def to_hit(self, obj, ctx: SearchContext) -> SearchHit:
        return SearchHit(
            id=str(obj.pk),
            kind=self.kind,
            title=channel_label(obj),
            trail=self.project_trail(ctx.project, parent_label='Channels'),
            updated_at=self.stamp(obj.updated_at),
        )


class MessageSource(SearchSource):
    requires_parent = True
    """Message bodies are typed JSON blocks, not a text column.

    `icontains` straight onto a JSONField renders Postgres' `->`
    operator, which SQLite cannot parse — so the blocks are cast to
    text first and matched there. It matches the odd block key along
    with the prose, which is a cheaper wrong than a search that only
    works on one backend.
    """

    kind = 'message'
    model = Message
    lexical_fields = ('_text',)

    def scoped(self, ctx: SearchContext) -> QuerySet:
        return (
            Message.objects
            .filter(
                conversation__project=ctx.project,
                # Same fence as `ChannelSource`, for the same reason: a
                # message links to its conversation, and a channel is
                # the only conversation kind with a page to link to.
                conversation__kind=ConversationKind.CHANNEL,
                conversation__participants__user=ctx.user,
                deleted_at__isnull=True,
            )
            .annotate(_text=Cast('content_blocks', TextField()))
            .select_related('conversation', 'sender_user')
            .distinct()
        )

    def to_hit(self, obj, ctx: SearchContext) -> SearchHit:
        return SearchHit(
            id=str(obj.pk),
            kind=self.kind,
            title=self._who(obj),
            snippet=obj.get_search_text(),
            trail=self.project_trail(
                ctx.project,
                parent_id=str(obj.conversation_id),
                parent_label=channel_label(obj.conversation),
            ),
            updated_at=self.stamp(obj.created_at),
        )

    @staticmethod
    def _who(obj) -> str:
        """A message's title is who said it — the text itself is the
        snippet, and repeating it in both places wastes the only line
        a row has for orientation."""
        from apps.users.serializers._utils import user_display_name

        if obj.sender_user_id:
            return f'{user_display_name(obj.sender_user)} in {channel_label(obj.conversation)}'
        return f'Your team in {channel_label(obj.conversation)}'


class MeetingSource(SearchSource):
    """Lexical on the title only, for now.

    A call's substance lives in its turns, and a transcript is far
    longer than one embedding window — searching it properly needs
    chunk-level vectors, which is its own piece of work. Matching the
    title is honest about what it can currently find.
    """

    kind = 'meeting'
    model = Call
    lexical_fields = ('title',)

    def scoped(self, ctx: SearchContext) -> QuerySet:
        return Call.objects.filter(project=ctx.project, user=ctx.user)

    def to_hit(self, obj, ctx: SearchContext) -> SearchHit:
        minutes = round((obj.duration_seconds or 0) / 60)
        return SearchHit(
            id=str(obj.pk),
            kind=self.kind,
            title=obj.title or 'Call',
            trail=self.project_trail(ctx.project, parent_label='Meetings'),
            updated_at=self.stamp(obj.started_at or obj.created_at),
            meta=[HitMeta(label=f'{minutes} min')] if minutes else [],
        )
