"""`AppTokenRequestSerializer` — what a screen asks of its token: read only, or as far as its grant goes."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppTokenRequestSerializer']


class AppTokenRequestSerializer(serializers.Serializer):
    read_only = serializers.BooleanField(required=False, default=False)
