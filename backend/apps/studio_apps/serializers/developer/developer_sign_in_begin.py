"""`DeveloperSignInBeginSerializer` — the apps CLI asking to sign in."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['DeveloperSignInBeginSerializer']


class DeveloperSignInBeginSerializer(serializers.Serializer):
    #: The computer's name, which the person sees when approving and later among their keys.
    name = serializers.CharField(max_length=120)
