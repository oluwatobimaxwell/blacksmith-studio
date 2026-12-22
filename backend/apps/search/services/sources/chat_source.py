"""`ChatSource`: a chat, found by its title or by anything said in it."""

from __future__ import annotations

from typing import Any, ClassVar

from apps.ai.models import Message
from apps.search.services.search_hit import SearchHit
from apps.search.services.sources.base import BODY_WEIGHT, SearchSource
from apps.search.services.sources.context import SearchContext
from apps.search.services.sources.message_text import MessageText

#: How many matching messages are read to find the chats they were said in.
MESSAGES_READ = 300


class ChatSource(SearchSource):
    """A chat the caller had: its title is weighed as a title, each word said in it as a body.

    Its row shows the latest message that says one of the words, kept from the pass that found it.
    """

    lexical_fields = ('title',)
    #: The field on a row naming the conversation its messages are in.
    conversation_field: ClassVar[str]

    def lexical(self, ctx: SearchContext, terms: list[str]) -> dict[Any, tuple[float, list[str]]]:
        scored = super().lexical(ctx, terms)
        lines = ctx.cache.setdefault(self._lines_key, {})
        for pk, (words, line) in self._said(ctx, terms).items():
            score, hits = scored.get(pk, (0.0, []))
            scored[pk] = (score + BODY_WEIGHT * len(words), hits + words)
            lines[pk] = line
        return scored

    def to_hit(self, obj, ctx: SearchContext) -> SearchHit:
        return SearchHit(
            id=str(obj.pk),
            kind=self.kind,
            title=obj.title or 'Untitled chat',
            snippet=ctx.cache.get(self._lines_key, {}).get(obj.pk, ''),
            trail=self.project_trail(ctx.project),
            updated_at=self.stamp(obj.updated_at),
        )

    @property
    def _lines_key(self) -> str:
        return f'{self.kind}:lines'

    def _said(self, ctx: SearchContext, terms: list[str]) -> dict[Any, tuple[list[str], str]]:
        """Each chat with something said in it holding a term: the terms it said, and the latest message saying one."""
        if not terms:
            return {}
        messages = MessageText.annotated(
            Message.objects.filter(
                conversation_id__in=self.scoped(ctx).values(self.conversation_field), deleted_at__isnull=True,
            ),
        ).filter(self.saying('_text', terms)).order_by('-created_at')

        said: dict[Any, tuple[set[str], Message]] = {}
        for message in messages[:MESSAGES_READ]:
            words, latest = said.setdefault(message.conversation_id, (set(), message))
            words.update(self.terms_in(message._text.lower(), terms))

        chat_of = dict(
            self.scoped(ctx).filter(**{f'{self.conversation_field}__in': list(said)})
            .values_list(self.conversation_field, 'pk'),
        )
        return {
            chat_of[conversation_id]: (sorted(words), latest.get_search_text())
            for conversation_id, (words, latest) in said.items()
            if conversation_id in chat_of
        }
