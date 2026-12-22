"""`SearchSource` — one searchable kind, and how to reach it.

Every source answers the same three questions: which rows of mine can
this caller see, which of them match these words, and which of them
sit near this vector. The service asks all of them and merges; a
source never knows it is one of thirteen.
"""

from __future__ import annotations

import logging
from abc import ABC, abstractmethod
from typing import Any, ClassVar, Iterable

from django.db import DatabaseError
from django.db.models import Q, QuerySet

from utils.models import is_searchable

from apps.search.services.search_hit import HitTrail, SearchHit
from apps.search.services.sources.context import SearchContext

logger = logging.getLogger(__name__)


#: Weights. A word in a title is worth more than the same word buried
#: in a body — a title is what the thing *is*, a body is what it
#: happens to mention.
TITLE_WEIGHT = 6.0
BODY_WEIGHT = 2.0
#: L2 distance on normalised vectors lands in [0, 2]. Mapped so a very
#: near neighbour scores about as much as a title word, and anything
#: past `SEMANTIC_CUTOFF` is dropped rather than ranked last — a weak
#: vector match is noise, and noise at the bottom of a short list is
#: indistinguishable from a wrong answer.
SEMANTIC_WEIGHT = 5.0
SEMANTIC_CUTOFF = 1.15


class SearchSource(ABC):
    """One kind of object, and how to search it."""

    kind: ClassVar[str]
    model: ClassVar[Any]
    #: ORM path from this model to the owning project, or '' when the
    #: model *is* the project. `None` means the source is unscoped
    #: (the curriculum belongs to no project).
    project_path: ClassVar[str | None] = ''
    #: Fields matched with `icontains`, most important first. The
    #: first is treated as the title for weighting.
    lexical_fields: ClassVar[tuple[str, ...]] = ()
    #: True when the client cannot build a link from the hit's own id
    #: alone — a task needs its sprint, a message its channel, a topic
    #: its track. The service drops a hit whose `parent_id` is missing
    #: rather than offering a row that opens on a 404.
    requires_parent: ClassVar[bool] = False

    # ── Reach ────────────────────────────────────────────────────────

    @abstractmethod
    def scoped(self, ctx: SearchContext) -> QuerySet:
        """Rows inside the context's project that the caller may see.

        Membership was already checked when the project was resolved,
        so scoping to it *is* the access check — which is why the
        context carries a project object rather than an id a source
        would have to trust.
        """

    # ── Legs ─────────────────────────────────────────────────────────

    def lexical(
        self, ctx: SearchContext, terms: list[str],
    ) -> dict[Any, tuple[float, list[str]]]:
        """Rows containing any of `terms`, scored by where they hit."""
        if not terms or not self.lexical_fields:
            return {}

        query = Q()
        for name in self.lexical_fields:
            query |= self.saying(name, terms)

        scored: dict[Any, tuple[float, list[str]]] = {}
        for obj in self.scoped(ctx).filter(query)[:60]:
            score = 0.0
            hits: list[str] = []
            for index, name in enumerate(self.lexical_fields):
                value = (self._read(obj, name) or '').lower()
                if not value:
                    continue
                found = self.terms_in(value, terms)
                score += (TITLE_WEIGHT if index == 0 else BODY_WEIGHT) * len(found)
                hits.extend(found)
            if score:
                scored[obj.pk] = (score, hits)
        return scored

    def semantic(self, ctx: SearchContext, k: int) -> dict[Any, float]:
        """Rows nearest the context's vector, scored by how near.

        A backend without pgvector is an expected condition, not an
        outage — the test runner and local dev both use SQLite. It
        degrades to no vector matches for this source, and crucially
        not to no matches at all: the lexical leg is a separate call
        and keeps its results.
        """
        if not self.supports_vectors or ctx.vector is None:
            return {}
        try:
            rows = list(self.model.objects.semantic_search(
                k=k, vector=ctx.vector, queryset=self.scoped(ctx),
            ))
        except DatabaseError:
            logger.debug('%s: no vector support, lexical only', self.kind)
            return {}

        scored: dict[Any, float] = {}
        for obj in rows:
            distance = getattr(obj, '_distance', None)
            if distance is None or distance > SEMANTIC_CUTOFF:
                continue
            scored[obj.pk] = round(
                max(0.0, SEMANTIC_CUTOFF - distance) * SEMANTIC_WEIGHT, 4,
            )
        return scored

    @property
    def supports_vectors(self) -> bool:
        return is_searchable(self.model)

    # ── Shaping ──────────────────────────────────────────────────────

    def hydrate(self, ctx: SearchContext, pks: Iterable[Any]) -> list[Any]:
        """Fetch the rows the legs agreed on, in one query."""
        return list(self.scoped(ctx).filter(pk__in=list(pks)))

    @abstractmethod
    def to_hit(self, obj, ctx: SearchContext) -> SearchHit:
        """Normalise one row into the shared shape."""

    # ── Helpers for subclasses ───────────────────────────────────────

    @staticmethod
    def saying(field: str, terms: Iterable[str]) -> Q:
        """Rows whose `field` holds any of `terms`."""
        query = Q()
        for term in terms:
            query |= Q(**{f'{field}__icontains': term})
        return query

    @staticmethod
    def terms_in(text: str, terms: Iterable[str]) -> list[str]:
        """The `terms` that `text`, already lowercased, holds."""
        return [term for term in terms if term in text]

    @staticmethod
    def _read(obj, path: str) -> str:
        value: Any = obj
        for part in path.split('__'):
            value = getattr(value, part, None)
            if value is None:
                return ''
        return str(value)

    @staticmethod
    def project_trail(project, parent_id: str = '', parent_label: str = '') -> HitTrail:
        organization = getattr(project, 'organization', None)
        return HitTrail(
            workspace_id=str(getattr(organization, 'pk', '') or ''),
            workspace_name=getattr(organization, 'name', '') or '',
            project_id=str(project.pk),
            project_name=project.name,
            parent_id=parent_id,
            parent_label=parent_label,
        )

    @staticmethod
    def stamp(value) -> str:
        return value.isoformat() if value else ''
