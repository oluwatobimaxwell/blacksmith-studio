"""The ticket written to fix a finding, as its page links to it."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['FixTicketSerializer']


class FixTicketSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    code = serializers.CharField()
    title = serializers.CharField()
    sprint_id = serializers.UUIDField()
