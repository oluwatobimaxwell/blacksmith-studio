"""The findings an action is for, by id."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['FindingIdsSerializer']


class FindingIdsSerializer(serializers.Serializer):
    finding_ids = serializers.ListField(child=serializers.UUIDField(), min_length=1, max_length=200)
