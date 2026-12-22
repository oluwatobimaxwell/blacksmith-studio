"""`ChatTranscript`: one table where what was said in a kind of chat is kept."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Callable

from django.db.models import Case, F, IntegerField, Max, OuterRef, QuerySet, Subquery, Value, When

from apps.search.services.sources.base import SearchSource


class ChatTranscript:
    """Rows said in chats: `chat_field` names the chat each belongs to, `text_field` the words matched, and
    `line_field` what is shown of the latest match, made readable by `line_of`."""

    def __init__(
        self,
        rows: QuerySet,
        *,
        chat_field: str,
        text_field: str,
        line_field: str,
        line_of: Callable[[Any], str] = str,
    ) -> None:
        self.rows = rows
        self.chat_field = chat_field
        self.text_field = text_field
        self.line_field = line_field
        self.line_of = line_of

    def found(self, terms: list[str], chats: int) -> dict[Any, tuple[set[str], datetime]]:
        """The `chats` chats something was latest said in holding a term: the terms each said, and when it last did."""
        flags = {
            f'_said_{at}': Max(
                Case(
                    When(**{f'{self.text_field}__icontains': term}, then=Value(1)),
                    default=Value(0),
                    output_field=IntegerField(),
                ),
            )
            for at, term in enumerate(terms)
        }
        rows = (
            self._saying(terms)
            .values(_chat=F(self.chat_field))
            .annotate(_latest=Max('created_at'), **flags)
            .order_by('-_latest')[:chats]
        )
        return {
            row['_chat']: ({term for at, term in enumerate(terms) if row[f'_said_{at}']}, row['_latest'])
            for row in rows
        }

    def latest_line(self, terms: list[str]) -> Subquery:
        """For annotating its chats: what the latest row saying a term holds."""
        latest = self._saying(terms).filter(**{self.chat_field: OuterRef('pk')}).order_by('-created_at')
        return Subquery(latest.values(self.line_field)[:1])

    def line(self, value: Any, terms: list[str]) -> str:
        """The last line of `value` holding a term: a row can hold a whole turn, of which one line is shown."""
        lines = [line.strip() for line in (self.line_of(value) or '').splitlines() if line.strip()]
        holding = [line for line in lines if SearchSource.terms_in(line.lower(), terms)]
        return (holding or lines or [''])[-1]

    def _saying(self, terms: list[str]) -> QuerySet:
        return self.rows.filter(SearchSource.saying(self.text_field, terms))
