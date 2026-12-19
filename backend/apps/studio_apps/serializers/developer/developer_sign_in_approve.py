"""`DeveloperSignInApproveSerializer` — approving a CLI's sign-in for one workspace."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['DeveloperSignInApproveSerializer']


class DeveloperSignInApproveSerializer(serializers.Serializer):
    workspace = serializers.UUIDField()
