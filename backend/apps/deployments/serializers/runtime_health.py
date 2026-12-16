"""How what an environment serves is running, and why when it is not."""

from __future__ import annotations

from rest_framework import serializers

from apps.deployments.enums import RuntimeState

__all__ = ['RuntimeHealthSerializer']


class RuntimeHealthSerializer(serializers.Serializer):
    state = serializers.ChoiceField(choices=RuntimeState.choices, read_only=True)
    #: One sentence on what is wrong; empty while it runs, or while nothing is served.
    detail = serializers.CharField(read_only=True)
