from __future__ import annotations

from rest_framework import serializers

__all__ = ['DisciplineCreateSerializer']


class DisciplineCreateSerializer(serializers.Serializer):
    """A new discipline: its name, a line on what it is, and the engineering focus it counts as ('' for none)."""

    label = serializers.CharField(max_length=60)
    description = serializers.CharField(max_length=160, required=False, allow_blank=True, default='')
    focus = serializers.CharField(max_length=32, required=False, allow_blank=True, default='')
