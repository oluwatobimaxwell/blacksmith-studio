"""`SerializerExtras`: what a product adds to a row as the API sends it."""

from __future__ import annotations

from copy import deepcopy

from django.db.models import Prefetch
from rest_framework.serializers import Field

__all__ = ['SerializerExtras']


class SerializerExtras:
    """One subclass for each kind of row. A product registers its own when it starts."""

    _fields: dict[str, Field]
    _related: list[str]
    _prefetches: list[str | Prefetch]

    def __init_subclass__(cls, **kwargs) -> None:
        super().__init_subclass__(**kwargs)
        cls._fields, cls._related, cls._prefetches = {}, [], []

    @classmethod
    def register(
        cls, *, fields: dict[str, Field], select_related: tuple[str, ...] = (), prefetch: tuple[str | Prefetch, ...] = (),
    ) -> None:
        """`fields` join every row sent; the rest is what they read, loaded once for a whole list."""
        cls._fields.update(fields)
        cls._related.extend(select_related)
        cls._prefetches.extend(prefetch)

    @classmethod
    def fields(cls) -> dict[str, Field]:
        """One of each for a serializer to keep."""
        return deepcopy(cls._fields)

    @classmethod
    def related(cls, through: str = '') -> tuple[str, ...]:
        """What to load with the row, or with one that reaches it `through` its own fields."""
        return tuple(f'{through}__{name}' if through else name for name in cls._related)

    @classmethod
    def prefetches(cls) -> list[str | Prefetch]:
        return deepcopy(cls._prefetches)
