"""`ChatSource`: a chat, found by its title or by anything said in it."""

from __future__ import annotations

from abc import abstractmethod
from typing import Any

from apps.search.services.search_hit import SearchHit
from apps.search.services.sources.base import BODY_WEIGHT, SearchSource
from apps.search.services.sources.chat_transcript import ChatTranscript
from apps.search.services.sources.context import SearchContext

#: How many chats each transcript offers, those something was latest said in first.
CHATS_READ = 60


class ChatSource(SearchSource):
    """A chat the caller had: its title is weighed as a title, each word said in it as a body.

    Its row shows the latest thing said holding one of the words, found in the same pass.
    """

    lexical_fields = ('title',)

    @abstractmethod
    def transcripts(self, ctx: SearchContext) -> list[ChatTranscript]:
        """Every table where what was said in these chats is kept."""

    def lexical(self, ctx: SearchContext, terms: list[str]) -> dict[Any, tuple[float, list[str]]]:
        scored = super().lexical(ctx, terms)
        lines = ctx.cache.setdefault(self._lines_key, {})
        for pk, (words, line) in self._said(ctx, terms).items():
            score, hits = scored.get(pk, (0.0, []))
            scored[pk] = (score + BODY_WEIGHT * len(words), hits + sorted(words))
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

    def _said(self, ctx: SearchContext, terms: list[str]) -> dict[Any, tuple[set[str], str]]:
        """Each chat something said in it holds a term: the terms said, and the latest thing said holding one."""
        if not terms:
            return {}
        transcripts = self.transcripts(ctx)
        found = [transcript.found(terms, CHATS_READ) for transcript in transcripts]
        chats = {pk for each in found for pk in each}
        if not chats:
            return {}
        lines = {
            row['pk']: row
            for row in self.scoped(ctx).filter(pk__in=chats).annotate(**{
                f'_line_{at}': transcript.latest_line(terms) for at, transcript in enumerate(transcripts)
            }).values('pk', *(f'_line_{at}' for at in range(len(transcripts))))
        }
        said: dict[Any, tuple[set[str], str]] = {}
        for pk in chats:
            if pk not in lines:
                continue
            words = set().union(*(each[pk][0] for each in found if pk in each))
            at = max((at for at, each in enumerate(found) if pk in each), key=lambda at: found[at][pk][1])
            said[pk] = (words, transcripts[at].line_of(lines[pk][f'_line_{at}']) or '')
        return said
