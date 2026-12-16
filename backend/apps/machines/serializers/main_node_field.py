"""`MainNodeField` — the node an infrastructure's deploys run on, by its id."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.machines.services import Infrastructures

__all__ = ['MainNodeField']


@extend_schema_field(serializers.UUIDField(allow_null=True))
class MainNodeField(serializers.Field):
    """Its main: its first manager until it is handed over. None before it has a node."""

    def __init__(self, **kwargs) -> None:
        super().__init__(source='*', read_only=True, **kwargs)

    def to_representation(self, infrastructure) -> str | None:
        main = Infrastructures.node(infrastructure)
        return str(main.pk) if main is not None else None
