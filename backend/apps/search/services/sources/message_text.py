"""`MessageText`: a message's words, matchable on every database."""

from __future__ import annotations

from django.db.models import QuerySet, TextField
from django.db.models.functions import Cast


class MessageText:
    """Message bodies are typed JSON blocks, not a text column. `icontains` straight onto a JSONField renders Postgres'
    `->` operator, which SQLite cannot parse, so the blocks are cast to text as `_text` and matched there. It matches the
    odd block key along with the prose, which is a cheaper wrong than a search that only works on one backend."""

    @staticmethod
    def annotated(messages: QuerySet) -> QuerySet:
        return messages.annotate(_text=Cast('content_blocks', TextField()))
