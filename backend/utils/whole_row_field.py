from __future__ import annotations

from rest_framework import serializers

__all__ = ['WholeRowField']


class WholeRowField(serializers.Field):
    """A read-only field worked out from the whole row rather than from one column."""

    def __init__(self, **kwargs) -> None:
        super().__init__(**{'source': '*', 'read_only': True, **kwargs})
