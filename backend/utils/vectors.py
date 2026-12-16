"""Vector arithmetic and capability checks over stored embeddings."""

from __future__ import annotations

from collections.abc import Sequence

import numpy as np
from django.db import connection
from pgvector.django import L2Distance


def supports_vector_search() -> bool:
    """Whether the live database can run pgvector's distance operators.

    Production is Postgres; dev and the test suite are SQLite, where
    `<->` is a syntax error rather than a missing feature. Callers use
    this to drop the semantic half of a ranking instead of raising —
    a dashboard that 500s off a nice-to-have signal is worse than one
    that quietly ranks on the other signals.
    """
    return connection.vendor == 'postgresql'


def centroid(vectors: Sequence) -> np.ndarray | None:
    """The mean of some embeddings, or `None` when there are none.

    Goes through numpy rather than `sum(vectors) / len(vectors)`
    because the two backends hand back different types: pgvector
    returns numpy arrays on Postgres and plain lists on SQLite, where
    `sum` starts from `0` and raises.
    """
    if not vectors:
        return None
    return np.mean(np.array(vectors, dtype=float), axis=0)


def centroid_of(queryset, *, field: str = 'embedding') -> np.ndarray | None:
    """One probe vector standing for everything in `queryset`.

    Silent when the backend cannot compare vectors anyway, so callers
    get a single `None` to branch on rather than each repeating the
    capability check before the query.
    """
    if not supports_vector_search():
        return None
    return centroid(list(
        queryset
        .exclude(**{f'{field}__isnull': True})
        .values_list(field, flat=True),
    ))


def with_distance(queryset, probe, *, field: str = 'embedding'):
    """`queryset` annotated with `_distance` from `probe`, or unchanged
    when there is no probe to measure against."""
    if probe is None:
        return queryset
    return queryset.annotate(_distance=L2Distance(field, probe))


def distances_by_pk(rows) -> dict:
    """`{pk: distance}` off rows `with_distance` annotated.

    Lets a scorer take the distance as an ordinary argument instead of
    reaching into a private attribute the caller may or may not have
    attached.
    """
    return {
        row.pk: row._distance
        for row in rows
        if getattr(row, '_distance', None) is not None
    }
