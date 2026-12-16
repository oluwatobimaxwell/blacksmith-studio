"""`ProjectSearchService` — one question asked of thirteen sources.

The shape of a search here is: resolve the fence, embed the query once,
ask every source both ways, merge, rank, facet, cut. Everything the
client sees — the counts, the `match` marker on each row, the strategy
the whole set was answered with — falls out of that one pass, which is
why it lives in one place rather than in thirteen views.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from datetime import timedelta

from django.utils import timezone

from apps.search.services.query import SearchQuery
from apps.search.services.search_hit import SearchHit
from apps.search.services.sources import SearchContext, SearchSources

logger = logging.getLogger(__name__)

#: How many rows each source may contribute before merging. Generous:
#: the cut that matters is the one after ranking, and a source starved
#: here can never win a place it deserved.
PER_SOURCE = 40

WINDOW_DAYS = {'24h': 1, '7d': 7, '30d': 30, '90d': 90}

#: Freshness settles ties, it never outranks relevance — so two equally
#: good answers put the live one first, and a stale-but-right answer is
#: never buried under a fresh-but-wrong one.
RECENCY_BONUS = 1.5
RECENCY_HALF_LIFE_DAYS = 30.0


@dataclass
class SearchResult:
    hits: list[SearchHit] = field(default_factory=list)
    total: int = 0
    facets: dict[str, list[dict]] = field(default_factory=dict)
    strategy: str = 'hybrid'
    took_ms: int = 0


class ProjectSearchService:
    """Federated search across one project."""

    def search(
        self,
        *,
        user,
        project,
        query: str,
        families: list[str] | None = None,
        kinds: list[str] | None = None,
        window: str | None = None,
        sort: str = 'relevance',
        limit: int = 30,
    ) -> SearchResult:
        started = timezone.now()
        parsed = SearchQuery.parse(query)
        if not parsed:
            return SearchResult(strategy='lexical')

        vector, semantic_ok = self._embed(parsed.text)
        ctx = SearchContext(user=user, project=project, vector=vector)

        hits = self._collect(ctx, parsed)
        hits = [h for h in hits if self._within(h, window)]

        # Facets are counted before the type filter so choosing "Docs"
        # leaves every other family still showing what it holds — a
        # count that zeroes its own siblings is one you can use once.
        facets = self._facets(hits)
        hits = [h for h in hits if self._is_kind(h, families, kinds)]
        hits = self._sort(hits, sort)

        return SearchResult(
            hits=hits[:limit],
            total=len(hits),
            facets=facets,
            strategy=self._strategy(hits, semantic_ok),
            took_ms=int((timezone.now() - started).total_seconds() * 1000),
        )

    # ── Legs ─────────────────────────────────────────────────────────

    def _embed(self, text: str) -> tuple[list[float] | None, bool]:
        """The query as a vector, or None and a lexical-only search.

        Every reason this fails — no provider configured, the model not
        downloaded, the API down, SQLite under the tests — is a reason
        to answer with what lexical matching can find rather than to
        return a 500. Search degrading is survivable; search being
        unavailable is not.
        """
        from apps.ai.services.embedding_service import EmbeddingService

        try:
            return EmbeddingService().embed_query(text), True
        except Exception:
            logger.warning('search: embedding unavailable, lexical only', exc_info=True)
            return None, False

    def _collect(self, ctx: SearchContext, parsed: SearchQuery) -> list[SearchHit]:
        collected: list[SearchHit] = []
        for source in SearchSources.all():
            try:
                collected.extend(self._from_source(source, ctx, parsed))
            except Exception:
                # One source failing is a gap in the results, not an
                # outage. A federated search that 500s because the
                # curriculum table is mid-migration is worse than one
                # that quietly returns twelve kinds instead of thirteen.
                logger.exception('search: source %s failed', source.kind)
        return collected

    def _from_source(
        self, source, ctx: SearchContext, parsed: SearchQuery,
    ) -> list[SearchHit]:
        lexical = source.lexical(ctx, parsed.terms)
        semantic = source.semantic(ctx, PER_SOURCE)
        if not lexical and not semantic:
            return []

        rows = source.hydrate(ctx, set(lexical) | set(semantic))
        hits: list[SearchHit] = []
        for row in rows:
            key = row['slug'] if isinstance(row, dict) else row.pk
            score, terms = lexical.get(key, (0.0, []))
            hit = source.to_hit(row, ctx)
            hit.lexical_score = score
            hit.semantic_score = semantic.get(key, 0.0)
            hit.matched_terms = terms
            if not self._is_openable(hit, source, ctx):
                continue
            hits.append(hit)
        return hits

    @staticmethod
    def _is_openable(hit: SearchHit, source, ctx: SearchContext) -> bool:
        """The last gate: could the caller actually open this row?

        Thirteen sources each scope themselves, and a fence is only as
        good as its leakiest one. This is the backstop — it costs
        nothing per row and turns a future source's mistake into a
        missing result rather than a leak, or into a dropped row rather
        than a link that lands on "not found".

        Three things have to hold. A hit that claims a project must
        claim *this* project. A hit inside a project needs its
        workspace, or the client builds `//projects/…` and the reader
        gets a 404 dressed up as a result. And a kind whose route needs
        more than its own id must actually carry it.
        """
        trail = hit.trail
        if trail.project_id and trail.project_id != str(ctx.project.pk):
            logger.error(
                'search: %s leaked a row from project %s',
                source.kind, trail.project_id,
            )
            return False
        if trail.project_id and not trail.workspace_id:
            logger.warning('search: %s hit has no workspace', source.kind)
            return False
        if source.requires_parent and not trail.parent_id:
            logger.warning(
                'search: dropping unlinkable %s %s', source.kind, hit.id,
            )
            return False
        return True

    # ── Shaping ──────────────────────────────────────────────────────

    @staticmethod
    def _within(hit: SearchHit, window: str | None) -> bool:
        days = WINDOW_DAYS.get(window or '')
        if not days or not hit.updated_at:
            return True
        from django.utils.dateparse import parse_datetime

        stamp = parse_datetime(hit.updated_at)
        if stamp is None:
            return True
        return stamp >= timezone.now() - timedelta(days=days)

    @staticmethod
    def _is_kind(
        hit: SearchHit, families: list[str] | None, kinds: list[str] | None,
    ) -> bool:
        if kinds and hit.kind not in kinds:
            return False
        if families and SearchSources.family_of(hit.kind) not in families:
            return False
        return True

    @staticmethod
    def _facets(hits: list[SearchHit]) -> dict[str, list[dict]]:
        families: dict[str, int] = {}
        kinds: dict[str, int] = {}
        for hit in hits:
            family = SearchSources.family_of(hit.kind) or 'work'
            families[family] = families.get(family, 0) + 1
            kinds[hit.kind] = kinds.get(hit.kind, 0) + 1
        return {
            'families': [
                {'key': k, 'label': k, 'count': v} for k, v in families.items()
            ],
            'kinds': [
                {'key': k, 'label': k, 'count': v} for k, v in kinds.items()
            ],
        }

    def _sort(self, hits: list[SearchHit], sort: str) -> list[SearchHit]:
        if sort == 'recent':
            return sorted(hits, key=lambda h: h.updated_at, reverse=True)
        return sorted(
            hits,
            key=lambda h: (h.score + self._freshness(h), h.updated_at),
            reverse=True,
        )

    @staticmethod
    def _freshness(hit: SearchHit) -> float:
        from django.utils.dateparse import parse_datetime

        if not hit.updated_at:
            return 0.0
        stamp = parse_datetime(hit.updated_at)
        if stamp is None:
            return 0.0
        age_days = max(0.0, (timezone.now() - stamp).total_seconds() / 86400)
        return max(0.0, RECENCY_BONUS - age_days / RECENCY_HALF_LIFE_DAYS)

    @staticmethod
    def _strategy(hits: list[SearchHit], semantic_ok: bool) -> str:
        if not semantic_ok:
            return 'lexical'
        if not hits:
            return 'hybrid'
        has_lexical = any(h.match != 'semantic' for h in hits)
        has_semantic = any(h.match != 'lexical' for h in hits)
        if has_lexical and has_semantic:
            return 'hybrid'
        return 'lexical' if has_lexical else 'semantic'
