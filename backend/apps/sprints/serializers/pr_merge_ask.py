"""What the Merge button sends: which pull request, when a chat has more than its own."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['PrMergeAskSerializer']


class PrMergeAskSerializer(serializers.Serializer):
    #: One of the chat's tickets, by id, for its own pull request; left out for the chat's or the ticket's own.
    ticket = serializers.UUIDField(required=False, allow_null=True)
