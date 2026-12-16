"""`SearchableModel` — pgvector embedding mixin + semantic-search manager.

Adds three columns to any model: `embedding` (VectorField),
`embedding_text_hash` (sha256 of the last embedded text — drives the
service's hash-skip), and `embedding_updated_at`.

Pair with a `post_save` signal that enqueues `ai.refresh_embedding`;
hash-skip in `EmbeddingService` keeps re-saves of unrelated fields
free of API calls.

The HNSW index that makes `semantic_search` fast is deliberately not
declared here or in any `Meta.indexes` — it lives in the migration,
via `utils.migrations.postgres_only_index`, which explains why.
"""

from __future__ import annotations

from typing import Any, ClassVar

from django.db import models
from pgvector.django import L2Distance, VectorField


# Default embedding dimensionality. Matches `settings.EMBEDDING_DIM`
# at module-load time; declared as a constant so the field signature is
# stable across migration autodetect runs (settings access at field
# definition would make migrations sensitive to env state).
# 384 matches `BAAI/bge-small-en-v1.5`, the default FastEmbed model.
EMBEDDING_DIMENSIONS = 384


_DEFERRED_EMBEDDING_FIELDS = (
    'embedding',
    'embedding_text_hash',
    'embedding_updated_at',
)


class SearchableManager(models.Manager):
    """Manager addition: `.semantic_search(query, k=10)` ranks rows by
    cosine-ish proximity to the query embedding.

    Uses L2 distance against pgvector since cosine and L2 are
    rank-equivalent on normalised vectors and L2 is the well-supported
    default. Embeds the query via `EmbeddingService`; one extra API
    call per search.

    `get_queryset` defers the embedding columns by default. Vectors
    are heavy (1.5-4KB per row deserialised), and 99% of reads never
    touch them — keeping them out of the default SELECT is a free
    perf win, and also means a corrupt/wrong-typed embedding column
    can't crash unrelated reads. `semantic_search` re-annotates the
    distance against the column directly in SQL, so defer doesn't
    affect search ranking.
    """

    def get_queryset(self) -> models.QuerySet:
        return super().get_queryset().defer(*_DEFERRED_EMBEDDING_FIELDS)

    def with_embedding(self) -> models.QuerySet:
        """Opt back into loading the embedding columns (e.g. the
        refresh task needs the existing hash). Use sparingly — most
        call sites should stay on the default deferred queryset."""

        return super().get_queryset()

    def semantic_search(
        self,
        query: str = '',
        *,
        k: int = 10,
        queryset: models.QuerySet | None = None,
        vector: list[float] | None = None,
    ) -> models.QuerySet:
        """Rank rows by proximity to `query`, or to a `vector` you
        already have.

        Pass `vector` when one search fans out across several models:
        embedding the query is a provider round-trip, and a federated
        search that let each model embed for itself would pay for the
        same sentence once per model. The caller embeds once and hands
        the same vector to every source.
        """

        if vector is None:
            from apps.ai.services.embedding_service import EmbeddingService

            vector = EmbeddingService().embed_query(query)
        base = queryset if queryset is not None else self.get_queryset()
        return (
            base
            .exclude(embedding__isnull=True)
            .annotate(_distance=L2Distance('embedding', vector))
            .order_by('_distance')[:k]
        )


class SearchableModel(models.Model):
    """Mixin that adds a pgvector embedding to any model.

    Subclasses declare one of:
      - `SEARCH_TEXT_FIELDS = ['title', 'body']` — joined with blank
        lines, falsy values dropped;
      - or override `get_search_text() -> str` for custom assembly
        (e.g. flattening JSON content blocks).
    """

    SEARCH_TEXT_FIELDS: ClassVar[list[str]] = []
    EMBEDDING_DIM: ClassVar[int] = EMBEDDING_DIMENSIONS

    embedding = VectorField(dimensions=EMBEDDING_DIMENSIONS, null=True, blank=True)
    embedding_text_hash = models.CharField(max_length=64, blank=True, default='')
    embedding_updated_at = models.DateTimeField(null=True, blank=True)

    objects = SearchableManager()

    class Meta:
        abstract = True

    def get_search_text(self) -> str:
        parts: list[str] = []
        for field in self.SEARCH_TEXT_FIELDS:
            value = getattr(self, field, '')
            if value:
                parts.append(str(value).strip())
        return '\n\n'.join(p for p in parts if p)


def is_searchable(cls: type) -> bool:
    """True if `cls` is a concrete subclass of `SearchableModel`."""

    if not isinstance(cls, type):
        return False
    if cls is SearchableModel:
        return False
    if not issubclass(cls, SearchableModel):
        return False
    meta: Any = getattr(cls, '_meta', None)
    return bool(meta and not meta.abstract)
