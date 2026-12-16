from __future__ import annotations

from rest_framework import serializers

__all__ = ['DisciplineUpdateSerializer']


class DisciplineUpdateSerializer(serializers.Serializer):
    """A change to a discipline: a custom discipline's name, description and focus, or whether a built-in one is hidden."""

    label = serializers.CharField(max_length=60, required=False)
    description = serializers.CharField(max_length=160, required=False, allow_blank=True)
    focus = serializers.CharField(max_length=32, required=False, allow_blank=True)
    is_hidden = serializers.BooleanField(required=False)
